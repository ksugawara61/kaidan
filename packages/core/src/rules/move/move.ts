import { enemyAt } from "../../domain/enemy/footprint.ts";
import { add, canStep, DIRS, reaches } from "../../domain/grid/grid.ts";
import type { Rng } from "../../domain/rng/rng.ts";
import type { Dir, Enemy, GameState } from "../../domain/state/types.ts";
import {
  armed,
  damage,
  hurtEnemy,
  withEvents,
  withLog,
} from "../combat/combat.ts";
import { stepOnItem } from "../item/inventory.ts";
import { greet, isCalmKeeper } from "../shop/shop.ts";

/** 敵を攻撃する。装備の上乗せも効く */
const attack = (state: GameState, rng: Rng, enemy: Enemy): GameState =>
  hurtEnemy(state, enemy, damage(rng, armed(state), enemy));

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
  const faced = { ...state, facing: dir };
  const from = state.player.pos;
  const delta = DIRS[dir];
  const target = add(from, delta);
  const enemy = enemyAt(state.enemies, target);
  if (enemy) {
    const talks =
      reaches(state.map, from, target) && isCalmKeeper(state, enemy);
    return talks
      ? { acted: true, state: greet(faced) }
      : { acted: false, state: faced };
  }
  if (!canStep(state.map, from, delta)) return { acted: false, state: faced };
  return {
    acted: true,
    state: stepOnItem({ ...faced, player: { ...state.player, pos: target } }),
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
  const faced = { ...state, facing: dir };
  const from = state.player.pos;
  const target = add(from, DIRS[dir]);
  const enemy = enemyAt(state.enemies, target);
  const swing = {
    type: "attack",
    attacker: state.player.id,
    from,
    to: target,
  } as const;
  if (!enemy || !reaches(state.map, from, target))
    return withEvents(
      { ...faced, log: withLog(state.log, "空を切った。") },
      swing,
    );
  if (isCalmKeeper(state, enemy)) return greet(faced);
  return attack(withEvents(faced, { ...swing, target: enemy.id }), rng, enemy);
};
