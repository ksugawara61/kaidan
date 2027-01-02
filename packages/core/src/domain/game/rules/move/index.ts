import { hasCondition } from "#game/shared/condition/index.ts";
import { add, canStep, DIRS, reaches } from "#game/shared/grid/index.ts";
import { equippedGear } from "#game/sub-domains/bag/index.ts";
import { wearSlot } from "#game/sub-domains/bag/sub-domains/wear/rules/index.ts";
import {
  enemyAt,
  isBig,
} from "#game/sub-domains/floor/sub-domains/enemy/footprint.ts";
import type { Enemy } from "#game/sub-domains/floor/sub-domains/enemy/types.ts";
import {
  greet,
  isCalmKeeper,
} from "#game/sub-domains/floor/sub-domains/shop/rules/index.ts";
import type { Dir, GameState } from "#game/types.ts";
import { createRng, type Rng, seedToState } from "#shared/rng/index.ts";
import { armed, damage, hurtEnemy } from "../combat/index.ts";
import { afflictEnemy } from "../condition/index.ts";
import { stepOnItem } from "../inventory/index.ts";
import { withEvents, withLog } from "../shared/index.ts";

/** 武器の効きを強める状態異常（霜狼の剣） */
const AFFLICTIONS = ["sleep", "slow", "sealed"] as const;

/**
 * 岩角の剣のような隙のできたボスに強い武器、霜狼の剣のような眠り・鈍足・封印の相手に強い武器で
 * 殴ったときの痛手（ほかはそのまま）
 */
const breakerBlow = (state: GameState, enemy: Enemy, dmg: number): number => {
  const gear = equippedGear(state.bag.inventory, state.bag.equipment.weapon);
  const opened = isBig(enemy) && (state.floor.boss?.stunned ?? 0) > 0;
  const weak = AFFLICTIONS.some((c) => hasCondition(enemy, c));
  const bonus = [
    opened ? gear?.breaker : undefined,
    weak ? gear?.afflicted : undefined,
  ].reduce<number>((sum, n) => sum + (n ?? 0), 0);
  return bonus > 0 ? Math.round((dmg * (100 + bonus)) / 100) : dmg;
};

/** 灰竜の剣のような、当たると炎で追い打ちする武器なら、生き残った敵を防御を無視して焼く */
const fireFollowUp = (state: GameState, id: number): GameState => {
  const fire = equippedGear(
    state.bag.inventory,
    state.bag.equipment.weapon,
  )?.fire;
  const target = state.floor.enemies.find((e) => e.id === id);
  if (!fire || !target) return state;
  return hurtEnemy(
    { ...state, log: withLog(state.log, "炎が燃え移った！") },
    target,
    fire,
  );
};

/**
 * 武器の効果のための 0〜99 の数。冒険のシードと手数と相手から決め、ゲームの乱数は引かない
 * （効果のある武器を持たなければ、冒険の流れは変わらない）
 */
const gearRoll = (state: GameState, id: number): number =>
  createRng(
    seedToState(
      state.seed ^
        Math.imul(state.turn + 1, 0x85ebca6b) ^
        Math.imul(id + 1, 0x9e3779b1),
    ),
  ).int(0, 99);

/** 苔の剣のような、当てるとときどき相手を鈍足にする武器なら、生き残った鈍足でない敵を slows % で鈍足にする */
const slowFollowUp = (state: GameState, id: number): GameState => {
  const slows = equippedGear(
    state.bag.inventory,
    state.bag.equipment.weapon,
  )?.slows;
  const target = state.floor.enemies.find((e) => e.id === id);
  if (!slows || !target || hasCondition(target, "slow")) return state;
  return gearRoll(state, id) < slows
    ? afflictEnemy(state, target, "slow")
    : state;
};

/** 敵を攻撃する。装備の上乗せと、工房の武器の効果も効き、当てた武器は傷む */
const attack = (state: GameState, rng: Rng, enemy: Enemy): GameState => {
  const dmg = breakerBlow(state, enemy, damage(rng, armed(state), enemy));
  const hit = slowFollowUp(
    fireFollowUp(hurtEnemy(state, enemy, dmg), enemy.id),
    enemy.id,
  );
  return wearSlot(hit, "weapon");
};

export type MoveResult =
  /** 手番を使った（移動か、店主に話しかけた） */
  | { readonly acted: true; readonly state: GameState }
  /** 壁や角・敵に阻まれた。向きだけ変わり、手番は使わない */
  | { readonly acted: false; readonly state: GameState };

/**
 * dir の方向へ動く。動ければ移動して足元の道具を拾う（店の売り物は拾わない）。先に敵がいれば殴らずに向きだけ変える
 * （攻撃は attack 行動だけ。怒っていない店主なら話しかける）。
 * 壁や角に阻まれたときも向きだけ変えて手番を使わない
 */
export const playerMove = (
  state: GameState,
  rng: Rng,
  dir: Dir,
): MoveResult => {
  const faced = { ...state, hero: { ...state.hero, facing: dir } };
  const from = state.hero.player.pos;
  const delta = DIRS[dir];
  const target = add(from, delta);
  const enemy = enemyAt(state.floor.enemies, target);
  if (enemy) {
    const talks =
      reaches(state.floor.map, from, target) && isCalmKeeper(state, enemy);
    return talks
      ? { acted: true, state: greet(faced) }
      : { acted: false, state: faced };
  }
  if (!canStep(state.floor.map, from, delta))
    return { acted: false, state: faced };
  return {
    acted: true,
    state: stepOnItem({
      ...faced,
      hero: { ...faced.hero, player: { ...state.hero.player, pos: target } },
    }),
  };
};

/**
 * dir の方向（向き）を向いて、その隣を攻撃する。歩かないので、敵がいなければ空を切る。
 * 怒っていない店主には話しかけ、間の角が壁なら届かない。どれでも手番は使う
 */
export const playerAttack = (
  state: GameState,
  rng: Rng,
  dir: Dir,
): GameState => {
  const faced = { ...state, hero: { ...state.hero, facing: dir } };
  const from = state.hero.player.pos;
  const target = add(from, DIRS[dir]);
  const enemy = enemyAt(state.floor.enemies, target);
  const swing = {
    type: "attack",
    attacker: state.hero.player.id,
    from,
    to: target,
  } as const;
  if (!enemy || !reaches(state.floor.map, from, target))
    return withEvents(
      { ...faced, log: withLog(state.log, "空を切った。") },
      swing,
    );
  if (isCalmKeeper(state, enemy)) return greet(faced);
  return attack(withEvents(faced, { ...swing, target: enemy.id }), rng, enemy);
};
