import { tileAt } from "../../domain/grid/grid.ts";
import { digest, HUNGER } from "../../domain/hunger/hunger.ts";
import { createItem, equipmentBonus } from "../../domain/item/items.ts";
import { createKnowledge } from "../../domain/knowledge/knowledge.ts";
import { createRng, type Rng, seedToState } from "../../domain/rng/rng.ts";
import type { Action, GameState } from "../../domain/state/types.ts";
import { computeFov } from "../../systems/fov/fov.ts";
import { withLog } from "../combat/combat.ts";
import {
  disturbAction,
  enemyRounds,
  tickPlayer,
} from "../condition/condition.ts";
import { labelItem } from "../identify/identify.ts";
import { dropItem } from "../item/inventory.ts";
import { useItem } from "../item/use.ts";
import { playerMove } from "../move/move.ts";
import { throwItem } from "../throw/throw.ts";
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
    version: 7,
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
    items: floor.items,
    // パンを 1 つ持って始める
    inventory: [createItem(rng, floor.nextId, "bread")],
    equipment: {},
    knowledge: createKnowledge(rng),
    fullness: HUNGER.max,
    maxFullness: HUNGER.max,
    log: ["地下 1 階に降り立った。"],
    status: "playing",
    nextId: floor.nextId + 1,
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
    items: floor.items,
    // 前の階の探索済みを持ち越さない
    explored: undefined,
    nextId: floor.nextId,
    log: withLog(state.log, `地下 ${depth} 階に降りた。`),
  });
};

/** 自然回復（満腹度があるときだけ）か、空腹で体力が減る */
const nextHp = (
  player: { hp: number; maxHp: number },
  turn: number,
  starving: boolean,
): number => {
  if (player.hp <= 0) return player.hp;
  if (starving) return player.hp - 1;
  const regen = turn % REGEN_INTERVAL === 0;
  return regen ? Math.min(player.maxHp, player.hp + 1) : player.hp;
};

/** 敵の手番、満腹度、自然回復、死亡判定 */
const endTurn = (state: GameState, rng: Rng): GameState => {
  const visible = computeFov(state.map, state.player.pos, FOV_RADIUS);
  const armor = equipmentBonus(state.inventory, state.equipment).def;
  let acted = { player: state.player, enemies: state.enemies, log: state.log };
  for (let r = enemyRounds(state); r > 0 && acted.player.hp > 0; r--)
    acted = enemiesAct({ ...state, ...acted, rng, visible, armor });
  const turn = state.turn + 1;
  const hunger = digest(state.fullness, turn);
  const hp = nextHp(acted.player, turn, hunger.starving);
  const lines = hunger.message ? [hunger.message] : [];
  if (hp <= 0) lines.push(`地下 ${state.depth} 階で力尽きた……`);
  return updateVision(
    tickPlayer({
      ...state,
      rngState: rng.state(),
      turn,
      player: { ...acted.player, hp },
      enemies: acted.enemies,
      fullness: hunger.fullness,
      log: withLog(acted.log, ...lines),
      status: hp <= 0 ? "dead" : "playing",
    }),
  );
};

/** 持ち物を使う行動。手番を使わなかった（持っていない・置けない）ときは undefined */
const ITEM_ACTIONS = {
  use: useItem,
  throw: throwItem,
  drop: (state: GameState, _rng: Rng, id: number) => dropItem(state, id),
} as const;

type FreeAction = Extract<Action, { type: "face" | "label" }>;

/** 向きを変える・名前を付けるのは手番を使わない */
const isFree = (action: Action): action is FreeAction =>
  action.type === "face" || action.type === "label";

const freeAction = (state: GameState, action: FreeAction): GameState =>
  action.type === "face"
    ? { ...state, facing: action.dir }
    : (labelItem(state, action.item, action.text) ?? state);

/**
 * 1 手進める。向きを変える・壁に向かって歩くといった手番を使わない行動は、
 * 向きだけ変えてターンを進めない
 */
export const step = (state: GameState, action: Action): GameState => {
  if (state.status !== "playing") return state;
  if (isFree(action)) return freeAction(state, action);
  const rng = createRng(state.rngState);
  const disturbed = disturbAction(state, rng, action);
  switch (disturbed.type) {
    case "descend":
      return descend(state, rng) ?? state;
    case "wait":
      return endTurn(state, rng);
    case "move": {
      const moved = playerMove(state, rng, disturbed.dir);
      // 混乱してよろけた先が壁でも手番は使う（同じ乱数で同じ向きに転び続けないように）
      const acted = moved.acted || disturbed !== action;
      return acted ? endTurn(moved.state, rng) : moved.state;
    }
    default: {
      const acted = ITEM_ACTIONS[disturbed.type](state, rng, disturbed.item);
      return acted ? endTurn(acted, rng) : state;
    }
  }
};

/** 同じシードと同じ行動列なら必ず同じ結果になる */
export const replay = (seed: number, actions: readonly Action[]): GameState =>
  actions.reduce(step, newGame(seed));
