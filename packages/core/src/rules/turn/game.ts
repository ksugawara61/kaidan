import { tileAt } from "../../domain/grid/grid.ts";
import { createRng, type Rng, seedToState } from "../../domain/rng/rng.ts";
import type { Action, GameState } from "../../domain/state/types.ts";
import { computeFov } from "../../systems/fov/fov.ts";
import { playerMove } from "../move/move.ts";
import { withLog } from "./combat.ts";
import { enemiesAct } from "./enemy-turn.ts";
import { buildFloor } from "./floor.ts";

export const FOV_RADIUS = 8;
/** この階の階段を降りると冒険をやり遂げる（ロードマップ段階 0 の仮の深さ） */
export const GOAL_DEPTH = 10;
const REGEN_INTERVAL = 10;
const PLAYER_BASE = { id: 0, hp: 20, maxHp: 20, atk: 4, def: 1 } as const;

type Unseen = Omit<GameState, "visible" | "explored"> & {
  readonly explored?: readonly boolean[];
};

/** 視界を計算し直し、見えたマスを探索済みに足す */
const updateVision = (state: Unseen): GameState => {
  const visible = computeFov(state.map, state.player.pos, FOV_RADIUS);
  const explored = visible.map((v, i) => v || (state.explored?.[i] ?? false));
  return { ...state, visible, explored };
};

export const newGame = (seed: number): GameState => {
  const rng = createRng(seedToState(seed));
  const floor = buildFloor(rng, 1, PLAYER_BASE, 1);
  return updateVision({
    version: 4,
    seed,
    rngState: rng.state(),
    depth: 1,
    turn: 0,
    map: floor.map,
    player: floor.player,
    facing: "down",
    level: 1,
    xp: 0,
    enemies: floor.enemies,
    log: ["地下 1 階に降り立った。"],
    status: "playing",
    nextId: floor.nextId,
  });
};

/** 階段の上なら次の階へ。体力を最大の 4 分の 1 回復する。目標の階なら冒険をやり遂げる */
const descend = (state: GameState, rng: Rng): GameState | undefined => {
  const { player } = state;
  if (tileAt(state.map, player.pos) !== "stairs") return undefined;
  if (state.depth >= GOAL_DEPTH)
    return {
      ...state,
      turn: state.turn + 1,
      status: "cleared",
      log: withLog(state.log, `地下 ${state.depth} 階の奥にたどり着いた！`),
    };
  const depth = state.depth + 1;
  const hp = Math.min(player.maxHp, player.hp + Math.floor(player.maxHp / 4));
  const floor = buildFloor(rng, depth, { ...player, hp }, state.nextId);
  return updateVision({
    ...state,
    rngState: rng.state(),
    depth,
    turn: state.turn + 1,
    map: floor.map,
    player: floor.player,
    enemies: floor.enemies,
    nextId: floor.nextId,
    log: withLog(state.log, `地下 ${depth} 階に降りた。`),
  });
};

/** 敵の手番、自然回復、死亡判定 */
const endTurn = (state: GameState, rng: Rng): GameState => {
  const visible = computeFov(state.map, state.player.pos, FOV_RADIUS);
  const acted = enemiesAct({ ...state, rng, visible });
  const turn = state.turn + 1;
  const regen = acted.player.hp > 0 && turn % REGEN_INTERVAL === 0;
  const hp = regen
    ? Math.min(acted.player.maxHp, acted.player.hp + 1)
    : acted.player.hp;
  const dead = hp <= 0;
  return updateVision({
    ...state,
    rngState: rng.state(),
    turn,
    player: { ...acted.player, hp },
    enemies: acted.enemies,
    log: dead
      ? withLog(acted.log, `地下 ${state.depth} 階で力尽きた……`)
      : acted.log,
    status: dead ? "dead" : "playing",
  });
};

/**
 * 1 手進める。向きを変える・壁に向かって歩くといった手番を使わない行動は、
 * 向きだけ変えてターンを進めない
 */
export const step = (state: GameState, action: Action): GameState => {
  if (state.status !== "playing") return state;
  const rng = createRng(state.rngState);
  switch (action.type) {
    case "descend":
      return descend(state, rng) ?? state;
    case "face":
      return { ...state, facing: action.dir };
    case "wait":
      return endTurn(state, rng);
    case "move": {
      const moved = playerMove(state, rng, action.dir);
      return moved.acted ? endTurn(moved.state, rng) : moved.state;
    }
  }
};

/** 同じシードと同じ行動列なら必ず同じ結果になる */
export const replay = (seed: number, actions: readonly Action[]): GameState =>
  actions.reduce(step, newGame(seed));
