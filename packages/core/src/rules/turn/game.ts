import { ENEMY_STATS, enemyStatsAt } from "../../domain/enemy/enemies.ts";
import {
  add,
  DIRS,
  isWalkable,
  samePos,
  tileAt,
} from "../../domain/grid/grid.ts";
import { gainXp } from "../../domain/level/level.ts";
import { createRng, type Rng, seedToState } from "../../domain/rng/rng.ts";
import type {
  Action,
  Dir,
  Enemy,
  GameState,
} from "../../domain/state/types.ts";
import { computeFov } from "../../systems/fov/fov.ts";
import { damage, withLog } from "./combat.ts";
import { enemiesAct } from "./enemy-turn.ts";
import { buildFloor } from "./floor.ts";

export const FOV_RADIUS = 8;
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
    version: 2,
    seed,
    rngState: rng.state(),
    depth: 1,
    turn: 0,
    map: floor.map,
    player: floor.player,
    level: 1,
    xp: 0,
    enemies: floor.enemies,
    log: ["地下 1 階に降り立った。"],
    status: "playing",
    nextId: floor.nextId,
  });
};

/** 敵を倒して経験値を得る。深い階の敵ほど多くもらえ、たまればレベルが上がる */
const defeat = (state: GameState, enemy: Enemy): GameState => {
  const { name, xp } = enemyStatsAt(enemy.kind, state.depth);
  const gained = gainXp(state, xp);
  const levelLogs = gained.levelUps.map(
    (level) => `レベル ${level} に上がった！`,
  );
  return {
    ...state,
    player: gained.player,
    level: gained.level,
    xp: gained.xp,
    enemies: state.enemies.filter((e) => e.id !== enemy.id),
    log: withLog(state.log, `${name}を倒した。経験値 ${xp}。`, ...levelLogs),
  };
};

/** 移動先に敵がいれば攻撃、床なら移動、壁なら undefined（手番を使わない） */
const playerMove = (
  state: GameState,
  rng: Rng,
  dir: Dir,
): GameState | undefined => {
  const target = add(state.player.pos, DIRS[dir]);
  const enemy = state.enemies.find((e) => samePos(e.pos, target));
  if (!enemy) {
    if (!isWalkable(state.map, target)) return undefined;
    return { ...state, player: { ...state.player, pos: target } };
  }
  const dmg = damage(rng, state.player, enemy);
  const hp = enemy.hp - dmg;
  const name = ENEMY_STATS[enemy.kind].name;
  if (hp <= 0) return defeat(state, enemy);
  const enemies = state.enemies.map((e) =>
    e.id === enemy.id ? { ...e, hp } : e,
  );
  return {
    ...state,
    enemies,
    log: withLog(state.log, `${name}に ${dmg} のダメージ。`),
  };
};

/** 階段の上なら次の階へ。体力を最大の 4 分の 1 回復する */
const descend = (state: GameState, rng: Rng): GameState | undefined => {
  const { player } = state;
  if (tileAt(state.map, player.pos) !== "stairs") return undefined;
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

/** 1 手進める。手番を使わない行動（壁に向かって歩くなど）は同じ state を返す */
export const step = (state: GameState, action: Action): GameState => {
  if (state.status !== "playing") return state;
  const rng = createRng(state.rngState);
  if (action.type === "descend") return descend(state, rng) ?? state;
  const acted =
    action.type === "move" ? playerMove(state, rng, action.dir) : state;
  return acted ? endTurn(acted, rng) : state;
};

/** 同じシードと同じ行動列なら必ず同じ結果になる */
export const replay = (seed: number, actions: readonly Action[]): GameState =>
  actions.reduce(step, newGame(seed));
