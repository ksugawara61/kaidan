import {
  hasCondition,
  removeCondition,
} from "../../domain/game/shared/condition/index.ts";
import {
  add,
  canStep,
  chebyshev,
  DIRS,
  dirOf,
  index,
  isWalkable,
  samePos,
} from "../../domain/game/shared/grid/index.ts";
import { removeItem } from "../../domain/game/sub-domains/bag/index.ts";
import {
  enemyAt,
  enemyCells,
} from "../../domain/game/sub-domains/floor/sub-domains/enemy/footprint.ts";
import {
  type Ability,
  ENEMY_STATS,
} from "../../domain/game/sub-domains/floor/sub-domains/enemy/stats.ts";
import type { Enemy } from "../../domain/game/sub-domains/floor/sub-domains/enemy/types.ts";
import type { GameState, Pos } from "../../domain/game/types.ts";
import type { Rng } from "../../domain/shared/rng/index.ts";
import { damage } from "../combat/index.ts";
import { nameOf } from "../identify/index.ts";
import { setPlayerHp, withLog } from "../shared/index.ts";
import { rustGear } from "../wear/index.ts";

/** 影の術師の魔法が届くマス数 */
export const MAGIC_RANGE = 6;

/** 封印されていなければ、その敵の特技 */
export const abilityOf = (enemy: Enemy): Ability | undefined =>
  hasCondition(enemy, "sealed") ? undefined : ENEMY_STATS[enemy.kind].ability;

const nameOfEnemy = (enemy: Enemy) => ENEMY_STATS[enemy.kind].name;

export const replaceEnemy = (state: GameState, enemy: Enemy): GameState => ({
  ...state,
  floor: {
    ...state.floor,
    enemies: state.floor.enemies.map((e) => (e.id === enemy.id ? enemy : e)),
  },
});

/** 誰もいない床のうち 1 つ */
export const randomFloor = (state: GameState, rng: Rng): Pos | undefined => {
  const taken = [
    state.hero.player.pos,
    ...state.floor.enemies.flatMap(enemyCells),
  ];
  const free: Pos[] = [];
  for (let y = 0; y < state.floor.map.height; y++)
    for (let x = 0; x < state.floor.map.width; x++) {
      const p = { x, y };
      if (isWalkable(state.floor.map, p) && !taken.some((t) => samePos(t, p)))
        free.push(p);
    }
  return free[rng.int(0, free.length - 1)];
};

/** 装備していない持ち物を 1 つ盗み、遠くの床へ逃げる。盗める物がなければ undefined */
export const steal = (
  state: GameState,
  rng: Rng,
  enemy: Enemy,
): GameState | undefined => {
  const { weapon, shield } = state.bag.equipment;
  const loose = state.bag.inventory.filter(
    (i) => i.id !== weapon && i.id !== shield,
  );
  const item = loose[rng.int(0, loose.length - 1)];
  const to = randomFloor(state, rng);
  if (!item || !to) return undefined;
  const line = `${nameOfEnemy(enemy)}に${nameOf(state, item)}を盗まれた！`;
  return replaceEnemy(
    {
      ...state,
      bag: removeItem(state.bag, item.id),
      log: withLog(state.log, line),
    },
    { ...enemy, pos: to, carrying: item },
  );
};

/** レベルを 1 下げる。最大体力・攻撃力も 1 レベル分下がる */
const drain = (state: GameState): GameState => {
  if (state.hero.level <= 1) return state;
  const { player } = state.hero;
  const maxHp = Math.max(1, player.maxHp - 4);
  return {
    ...state,
    hero: {
      ...state.hero,
      level: state.hero.level - 1,
      xp: 0,
      player: {
        ...player,
        maxHp,
        hp: Math.min(player.hp, maxHp),
        atk: Math.max(1, player.atk - 1),
      },
    },
    log: withLog(state.log, "レベルが下がった……"),
  };
};

/** 殴ったあとの特技。錆びは 3 回に 1 回、レベル下げは 4 回に 1 回 */
export const afterHit = (
  state: GameState,
  rng: Rng,
  enemy: Enemy,
): GameState => {
  const ability = abilityOf(enemy);
  if (ability === "rust" && rng.int(1, 3) === 1) return rustGear(state, rng);
  if (ability === "drain" && rng.int(1, 4) === 1) return drain(state);
  return state;
};

/** 敵からプレイヤーまで、まっすぐ（縦・横・斜め）さえぎられずに届くか */
const clearLine = (state: GameState, from: Pos): boolean => {
  const dx = state.hero.player.pos.x - from.x;
  const dy = state.hero.player.pos.y - from.y;
  const dist = chebyshev(from, state.hero.player.pos);
  if (
    dist > MAGIC_RANGE ||
    (dx !== 0 && dy !== 0 && Math.abs(dx) !== Math.abs(dy))
  )
    return false;
  const dir = dirOf({ x: Math.sign(dx), y: Math.sign(dy) });
  if (!dir) return false;
  let pos = from;
  for (let n = 1; n < dist; n++) {
    if (!canStep(state.floor.map, pos, DIRS[dir])) return false;
    pos = add(pos, DIRS[dir]);
    if (enemyAt(state.floor.enemies, pos)) return false;
  }
  return canStep(state.floor.map, pos, DIRS[dir]);
};

/** 離れた一直線上にプレイヤーがいれば、2 回に 1 回魔法を撃つ。撃たなければ undefined */
export const castMagic = (
  state: GameState,
  ctx: { rng: Rng; armor: number },
  enemy: Enemy,
): GameState | undefined => {
  if (abilityOf(enemy) !== "magic" || !clearLine(state, enemy.pos))
    return undefined;
  if (ctx.rng.int(1, 2) === 1) return undefined;
  const { player } = state.hero;
  const dmg = damage(ctx.rng, enemy, {
    ...player,
    def: player.def + ctx.armor,
  });
  return {
    ...setPlayerHp(state, player.hp - dmg),
    log: withLog(
      state.log,
      `${nameOfEnemy(enemy)}の攻撃。魔法で ${dmg} のダメージ。`,
    ),
  };
};

/** 眠っている眠り蜘蛛は、プレイヤーが隣に来ると目を覚ます */
export const wakeIfNear = (state: GameState, enemy: Enemy): GameState => {
  const near = chebyshev(enemy.pos, state.hero.player.pos) <= 1;
  if (abilityOf(enemy) !== "dormant" || !near || !hasCondition(enemy, "sleep"))
    return replaceEnemy(state, enemy);
  return {
    ...replaceEnemy(state, removeCondition(enemy, "sleep")),
    log: withLog(state.log, `${nameOfEnemy(enemy)}が目を覚ました！`),
  };
};

/** 見えているマスにいるか（ボスは占めるマスのどれかが見えていれば） */
export const isVisible = (
  state: GameState,
  visible: readonly boolean[],
  enemy: Enemy,
): boolean => enemyCells(enemy).some((c) => visible[index(state.floor.map, c)]);
