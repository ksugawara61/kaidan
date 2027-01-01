import {
  enemyAt,
  type Action,
  type Dir,
  type GameState,
  type SkillKind,
  summarizeGame,
} from "@kaidan/core";
import { canStep, STEPS } from "./grid.ts";

/** 体力で払う技は、払ったあとに最大体力のこの割合が残るときだけ使う */
const KEEP_HP = 0.75;
/** 周りにこの数以上の敵がいればなぎ払う */
const SWEEP_AT = 2;
/** 見えている敵がこの数以上なら雄叫び */
const ROAR_AT = 3;

/** 怒っていない店主は狙わない */
const hostile = (state: GameState, id: number): boolean =>
  !(
    state.floor.shop &&
    !state.floor.shop.angry &&
    state.floor.shop.keeper === id
  );

/** 角をまたがずに殴れる隣の敵の向き */
const adjacent = (state: GameState): Dir[] => {
  const p = state.hero.player.pos;
  return STEPS.filter((s) =>
    state.floor.enemies.some(
      (e) =>
        hostile(state, e.id) &&
        enemyAt([e], { x: p.x + s.x, y: p.y + s.y }) &&
        canStep(state, p, s),
    ),
  ).map((s) => s.dir);
};

const visible = (state: GameState): number =>
  state.floor.enemies.filter(
    (e) =>
      hostile(state, e.id) &&
      state.floor.visible[e.pos.y * state.floor.map.width + e.pos.x],
  ).length;

/**
 * 体力で払う技（戦士）を使う手。見えている敵が多ければ雄叫び、周りに 2 体以上いればなぎ払い、
 * 隣に敵がいれば向き直って渾身の一撃。払ったあとに体力の 4 分の 3 を残せないときは使わない。
 * 敵がいないときに休んで体力を戻してから使う手も試したが、自然回復は満腹度と同じ速さで減るので踏破率は上がらなかった
 */
export const chooseMartial = (state: GameState): Action | undefined => {
  const { hp, maxHp } = state.hero.player;
  const can = (kind: SkillKind) => {
    const skill = summarizeGame(state).skills.find((s) => s.kind === kind);
    return !!skill?.usable && hp - skill.cost >= maxHp * KEEP_HP;
  };
  const near = adjacent(state);
  if (visible(state) >= ROAR_AT && can("roar"))
    return { type: "skill", skill: "roar" };
  if (near.length >= SWEEP_AT && can("sweep"))
    return { type: "skill", skill: "sweep" };
  const [dir] = near;
  if (!dir || !can("smash")) return undefined;
  return dir === state.hero.facing
    ? { type: "skill", skill: "smash" }
    : { type: "face", dir };
};
