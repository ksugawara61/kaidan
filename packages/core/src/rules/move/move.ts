import {
  add,
  canStep,
  DIRS,
  reaches,
  samePos,
} from "../../domain/grid/grid.ts";
import type { Rng } from "../../domain/rng/rng.ts";
import type { Dir, Enemy, GameState } from "../../domain/state/types.ts";
import { armed, damage, hurtEnemy } from "../combat/combat.ts";
import { pickUp } from "../item/inventory.ts";
import { greet, isCalmKeeper } from "../shop/shop.ts";

/** 敵を攻撃する。装備の上乗せも効く */
const attack = (state: GameState, rng: Rng, enemy: Enemy): GameState =>
  hurtEnemy(state, enemy, damage(rng, armed(state), enemy));

export type MoveResult =
  /** 手番を使った（移動か攻撃） */
  | { readonly acted: true; readonly state: GameState }
  /** 壁や角に阻まれた。向きだけ変わり、手番は使わない */
  | { readonly acted: false; readonly state: GameState };

/**
 * dir の方向へ動く。先に敵がいて角をまたがずに届けば攻撃（怒っていない店主なら話しかける）、動ければ移動して足元の道具を拾う。
 * どちらでもなければ向きだけ変えて手番を使わない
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
  const enemy = state.enemies.find((e) => samePos(e.pos, target));
  if (enemy) {
    if (!reaches(state.map, from, target))
      return { acted: false, state: faced };
    // 怒っていない店主には話しかける（殴らない）
    if (isCalmKeeper(state, enemy)) return { acted: true, state: greet(faced) };
    return { acted: true, state: attack(faced, rng, enemy) };
  }
  if (!canStep(state.map, from, delta)) return { acted: false, state: faced };
  return {
    acted: true,
    state: pickUp({ ...faced, player: { ...state.player, pos: target } }),
  };
};
