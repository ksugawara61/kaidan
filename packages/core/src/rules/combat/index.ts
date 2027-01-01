import { equipmentBonus } from "../../domain/bag/index.ts";
import { wearPart } from "../../domain/boss/parts.ts";
import { hasCondition, removeCondition } from "../../domain/condition/index.ts";
import { dropOf } from "../../domain/enemy/drops.ts";
import { enemyAt, isBig } from "../../domain/enemy/footprint.ts";
import { enemyStatsAt } from "../../domain/enemy/index.ts";
import { ENEMY_STATS } from "../../domain/enemy/stats.ts";
import type { Enemy } from "../../domain/enemy/types.ts";
import {
  ALL_DIRS,
  add,
  DIRS,
  isWalkable,
  samePos,
} from "../../domain/grid/index.ts";
import {
  JOB_DEFS,
  SKILL_DEFS,
  skillsLearnedAt,
} from "../../domain/job/index.ts";
import { gainXp } from "../../domain/level/index.ts";
import { addMaterials, formatMaterials } from "../../domain/material/index.ts";
import type { Rng } from "../../domain/rng/index.ts";
import type {
  Actor,
  GameEvent,
  GameState,
  Pos,
} from "../../domain/state/types.ts";

export const LOG_LIMIT = 5;

/** 攻撃力 − 防御力 ± 1。最低でも 1 は通る */
export const damage = (rng: Rng, attacker: Actor, defender: Actor): number =>
  Math.max(1, attacker.atk - defender.def + rng.int(-1, 1));

export const withLog = (log: readonly string[], ...lines: string[]): string[] =>
  [...log, ...lines].slice(-LOG_LIMIT);

/** この手で起きたことを足す */
export const withEvents = (
  state: GameState,
  ...events: GameEvent[]
): GameState => ({ ...state, events: [...state.events, ...events] });

/** プレイヤーの体力を hp にする。減ったなら、減った分を起きたこととして残す */
export const setPlayerHp = (state: GameState, hp: number): GameState => {
  const { player } = state.hero;
  const next = { ...state, hero: { ...state.hero, player: { ...player, hp } } };
  const amount = player.hp - hp;
  return amount > 0
    ? withEvents(next, {
        type: "damage",
        target: player.id,
        pos: player.pos,
        amount,
      })
    : next;
};

/** 装備の上乗せを足したプレイヤーの攻撃力・防御力 */
export const armed = (state: Pick<GameState, "hero" | "bag">): Actor => {
  const { player } = state.hero;
  const bonus = equipmentBonus(state.bag.inventory, state.bag.equipment);
  return {
    ...player,
    atk: player.atk + bonus.atk,
    def: player.def + bonus.def,
  };
};

/** 誰もいない、道具も落ちていない隣の床（なければ undefined） */
const freeNeighbor = (state: GameState, pos: Pos): Pos | undefined =>
  [pos, ...ALL_DIRS.map((d) => add(pos, DIRS[d]))].find(
    (p) =>
      isWalkable(state.floor.map, p) &&
      !samePos(p, state.hero.player.pos) &&
      !enemyAt(state.floor.enemies, p),
  );

/** 盗んだ物を持っていた敵が倒れると、その場（ふさがっていれば隣）に落とす。お金はその場に落とす */
const dropCarried = (before: GameState, enemy: Enemy): GameState => {
  const state = enemy.gold
    ? {
        ...before,
        floor: {
          ...before.floor,
          goldPiles: [
            ...before.floor.goldPiles.filter((p) => !samePos(p.pos, enemy.pos)),
            { pos: enemy.pos, amount: enemy.gold },
          ],
        },
      }
    : before;
  const at = enemy.carrying && freeNeighbor(state, enemy.pos);
  if (
    !enemy.carrying ||
    !at ||
    state.floor.items.some((f) => samePos(f.pos, at))
  )
    return state;
  return {
    ...state,
    floor: {
      ...state.floor,
      items: [...state.floor.items, { pos: at, item: enemy.carrying }],
    },
  };
};

/** 分裂する敵は、傷ついて生き残ると隣に同じ体力の分身を出す */
const split = (state: GameState, enemy: Enemy): GameState => {
  const ability = hasCondition(enemy, "sealed")
    ? undefined
    : ENEMY_STATS[enemy.kind].ability;
  const at = ability === "split" ? freeNeighbor(state, enemy.pos) : undefined;
  if (!at || samePos(at, enemy.pos)) return state;
  const twin: Enemy = { ...enemy, id: state.nextId, pos: at, energy: 0 };
  return {
    ...state,
    floor: { ...state.floor, enemies: [...state.floor.enemies, twin] },
    nextId: state.nextId + 1,
    log: withLog(state.log, `${ENEMY_STATS[enemy.kind].name}が分裂した！`),
  };
};

/** 倒した敵が落とした素材を集める（持ち物の枠は使わない）。何も落とさなければそのまま */
const gather = (state: GameState, enemy: Enemy): GameState => {
  const found = dropOf(enemy.kind, state.seed, enemy.id);
  const text = formatMaterials(found);
  if (!text) return state;
  return {
    ...state,
    bag: { ...state.bag, materials: addMaterials(state.bag.materials, found) },
    log: withLog(state.log, `${text}を手に入れた。`),
  };
};

/** 敵を倒して経験値と素材を得る。深い階の敵ほど経験値を多くもらえ、たまればレベルが上がる */
const defeat = (before: GameState, enemy: Enemy): GameState => {
  const state = dropCarried(before, enemy);
  const { name, xp } = enemyStatsAt(enemy.kind, state.depth);
  const gained = gainXp(state.hero, xp, JOB_DEFS[state.job].growth);
  const fell: GameEvent = {
    type: "defeat",
    target: enemy.id,
    kind: enemy.kind,
    pos: enemy.pos,
  };
  const levelLogs = gained.levelUps.flatMap((level) => [
    `レベル ${level} に上がった！`,
    ...skillsLearnedAt(state.job, level).map(
      (s) => `${SKILL_DEFS[s].name}を覚えた！`,
    ),
  ]);
  return {
    ...state,
    hero: {
      ...state.hero,
      player: gained.player,
      level: gained.level,
      xp: gained.xp,
    },
    floor: {
      ...state.floor,
      enemies: state.floor.enemies.filter((e) => e.id !== enemy.id),
    },
    log: withLog(state.log, `${name}を倒した。経験値 ${xp}。`, ...levelLogs),
    events: [...state.events, fell],
  };
};

/** ボスの部位を傷める。壊れたら記録に出し、その部位の素材を余分に集める */
const hitPart = (state: GameState, enemy: Enemy, dmg: number): GameState => {
  if (!state.floor.boss || !isBig(enemy)) return state;
  const { fight, broke } = wearPart(state.floor.boss, enemy.kind, dmg);
  if (!broke) return { ...state, floor: { ...state.floor, boss: fight } };
  const text = formatMaterials(broke.bonus);
  return {
    ...state,
    floor: { ...state.floor, boss: fight },
    bag: {
      ...state.bag,
      materials: addMaterials(state.bag.materials, broke.bonus),
    },
    log: withLog(state.log, broke.message, `${text}を手に入れた。`),
  };
};

/** 敵に dmg のダメージを与える。体力が尽きれば倒す */
export const hurtEnemy = (
  before: GameState,
  enemy: Enemy,
  dmg: number,
): GameState => {
  const hp = enemy.hp - dmg;
  const state = withEvents(before, {
    type: "damage",
    target: enemy.id,
    pos: enemy.pos,
    amount: Math.min(dmg, enemy.hp),
  });
  if (hp <= 0) return gather(defeat(state, enemy), enemy);
  const hurt = {
    ...state,
    floor: {
      ...state.floor,
      // 殴られると目を覚ます
      enemies: state.floor.enemies.map((e) =>
        e.id === enemy.id ? removeCondition({ ...e, hp }, "sleep") : e,
      ),
    },
    log: withLog(
      state.log,
      `${ENEMY_STATS[enemy.kind].name}に ${dmg} のダメージ。`,
    ),
  };
  return split(hitPart(hurt, enemy, dmg), { ...enemy, hp });
};
