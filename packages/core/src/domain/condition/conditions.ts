import type { Actor } from "../actor/types.ts";
import type { Speed } from "../enemy/stats.ts";
import type { Condition, Conditions } from "./types.ts";

export type ConditionDef = {
  readonly name: string;
  /** かかったときに続くターン数 */
  readonly turns: number;
  /** かかったときの記録（主語を付けて出す） */
  readonly start: string;
  /** 切れたときの記録 */
  readonly end: string;
};

/** 状態異常。プレイヤーにも敵にもかかり、ターンごとに 1 ずつ減って 0 で切れる */
export const CONDITIONS: Readonly<Record<Condition, ConditionDef>> = {
  sleep: {
    name: "眠り",
    turns: 5,
    start: "眠ってしまった",
    end: "目を覚ました",
  },
  confused: {
    name: "混乱",
    turns: 8,
    start: "混乱した",
    end: "混乱がおさまった",
  },
  slow: {
    name: "鈍足",
    turns: 10,
    start: "動きが遅くなった",
    end: "動きが元に戻った",
  },
  fast: {
    name: "倍速",
    turns: 15,
    start: "動きが速くなった",
    end: "動きが元に戻った",
  },
  sealed: {
    name: "封印",
    turns: 30,
    start: "特技を封じられた",
    end: "封印が解けた",
  },
};

/** 一緒にかからない組（かけると相手が消える） */
const OPPOSITE: Readonly<Partial<Record<Condition, Condition>>> = {
  slow: "fast",
  fast: "slow",
};

export const hasCondition = (actor: Actor, condition: Condition): boolean =>
  (actor.conditions?.[condition] ?? 0) > 0;

/** 状態異常をかける。かかっていれば長いほうに合わせる */
export const addCondition = <T extends Actor>(
  actor: T,
  condition: Condition,
  turns = CONDITIONS[condition].turns,
): T => {
  const { [OPPOSITE[condition] ?? condition]: _gone, ...rest } =
    actor.conditions ?? {};
  const current = actor.conditions?.[condition] ?? 0;
  return {
    ...actor,
    conditions: { ...rest, [condition]: Math.max(current, turns) },
  };
};

/** 状態異常を取り除く */
export const removeCondition = <T extends Actor>(
  actor: T,
  condition: Condition,
): T => {
  if (!hasCondition(actor, condition)) return actor;
  const { [condition]: _gone, ...rest } = actor.conditions ?? {};
  return { ...actor, conditions: rest };
};

/** 1 ターン進める。切れた状態異常を返す */
export const tickConditions = <T extends Actor>(
  actor: T,
): { actor: T; ended: Condition[] } => {
  const entries = Object.entries(actor.conditions ?? {}) as [
    Condition,
    number,
  ][];
  if (entries.length === 0) return { actor, ended: [] };
  const conditions: Conditions = {};
  const ended: Condition[] = [];
  for (const [condition, turns] of entries) {
    if (turns > 1) conditions[condition] = turns - 1;
    else ended.push(condition);
  }
  return { actor: { ...actor, conditions }, ended };
};

/** かかっている状態異常の名前（表示用、決まった並び） */
export const conditionNames = (actor: Actor): string[] =>
  (Object.keys(CONDITIONS) as Condition[])
    .filter((c) => hasCondition(actor, c))
    .map((c) => CONDITIONS[c].name);

const SPEEDS: readonly Speed[] = ["slow", "normal", "fast"];

/** 鈍足・倍速で 1 段ずらした速さ */
export const shiftSpeed = (speed: Speed, actor: Actor): Speed => {
  const shift =
    (hasCondition(actor, "fast") ? 1 : 0) -
    (hasCondition(actor, "slow") ? 1 : 0);
  const i = Math.min(
    SPEEDS.length - 1,
    Math.max(0, SPEEDS.indexOf(speed) + shift),
  );
  return SPEEDS[i] ?? speed;
};
