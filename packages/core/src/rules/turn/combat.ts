import type { Rng } from "../../domain/rng/rng.ts";
import type { Actor } from "../../domain/state/types.ts";

export const LOG_LIMIT = 5;

/** 攻撃力 − 防御力 ± 1。最低でも 1 は通る */
export const damage = (rng: Rng, attacker: Actor, defender: Actor): number =>
  Math.max(1, attacker.atk - defender.def + rng.int(-1, 1));

export const withLog = (log: readonly string[], ...lines: string[]): string[] =>
  [...log, ...lines].slice(-LOG_LIMIT);
