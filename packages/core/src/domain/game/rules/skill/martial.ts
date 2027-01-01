import { add, DIRS, reaches } from "#game/shared/grid/index.ts";
import { wearSlot } from "#game/sub-domains/bag/sub-domains/wear/rules/index.ts";
import {
  nearestCell,
  occupies,
  seenBy,
} from "#game/sub-domains/floor/sub-domains/enemy/footprint.ts";
import type { Enemy } from "#game/sub-domains/floor/sub-domains/enemy/types.ts";
import { isCalmKeeper } from "#game/sub-domains/floor/sub-domains/shop/rules/index.ts";
import type { GameState } from "#game/types.ts";
import { armed, hurtEnemy } from "../combat/index.ts";
import { afflictEnemy } from "../condition/index.ts";
import { withEvents, withLog } from "../shared/index.ts";

/** 装備を足した攻撃力に bonus を上乗せし、相手の防御を引いた強さ（最低 1） */
const blow = (state: GameState, enemy: Enemy, bonus: number): number =>
  Math.max(1, armed(state).atk + bonus - enemy.def);

/** 怒っていない店主は技の相手にしない */
const foes = (state: GameState, pick: (e: Enemy) => boolean): Enemy[] =>
  state.floor.enemies.filter((e) => !isCalmKeeper(state, e) && pick(e));

/** 敵それぞれに、今の状態で効き目を出す（途中で倒れた敵は飛ばす） */
const each = (
  state: GameState,
  targets: readonly Enemy[],
  hit: (s: GameState, e: Enemy) => GameState,
): GameState =>
  targets.reduce((s, target) => {
    const current = s.floor.enemies.find((e) => e.id === target.id);
    return current ? hit(s, current) : s;
  }, state);

/** 渾身の一撃。向いている隣の敵を、攻撃力の 2 倍（と power）で殴る。当てた武器は傷む */
export const smash = (state: GameState, power: number): GameState => {
  const from = state.hero.player.pos;
  const to = add(from, DIRS[state.hero.facing]);
  const [enemy] = foes(
    state,
    (e) => occupies(e, to) && reaches(state.floor.map, from, to),
  );
  const swing = {
    type: "attack",
    attacker: state.hero.player.id,
    from,
    to,
  } as const;
  if (!enemy)
    return withEvents(
      { ...state, log: withLog(state.log, "空を切った。") },
      swing,
    );
  const swung = withEvents(state, { ...swing, target: enemy.id });
  const dmg = blow(state, enemy, armed(state).atk + power);
  return wearSlot(hurtEnemy(swung, enemy, dmg), "weapon");
};

/** なぎ払い。角をまたがずに届く周りの敵すべてを殴る（武器は当てた敵の数だけ傷む） */
export const sweep = (state: GameState, power: number): GameState => {
  const from = state.hero.player.pos;
  const near = foes(state, (e) =>
    reaches(state.floor.map, from, nearestCell(e, from)),
  );
  if (near.length === 0)
    return { ...state, log: withLog(state.log, "空を切った。") };
  return each(state, near, (s, e) =>
    wearSlot(hurtEnemy(s, e, blow(s, e, power)), "weapon"),
  );
};

/** 雄叫び。見えている敵をひるませて鈍足にする */
export const roar = (state: GameState): GameState =>
  each(
    state,
    foes(state, (e) => seenBy(state.floor.visible, state.floor.map, e)),
    (s, e) => afflictEnemy(s, e, "slow"),
  );
