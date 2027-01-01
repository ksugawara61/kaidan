import {
  enemyAt,
  type Action,
  type Dir,
  type Enemy,
  type GameState,
  type SkillKind,
  summarizeGame,
} from "@kaidan/core";
import { canStep, STEPS } from "./grid.ts";

/** 呪文を唱えたあとにも残しておく満腹度（次の食べ物までのつなぎ） */
const CAST_RESERVE = 10;
/** 祈ったあとに残しておく満腹度。体力が危ないときなので呪文より低くてよい */
const PRAY_RESERVE = 5;
/** 体力がこの割合を切ったら祈る */
const PRAY_BELOW = 0.6;
/** 体力がこの割合を切ったら、隣の敵を吹き飛ばして離れる */
const GUST_BELOW = 0.4;
/** 火の玉・吹き飛ばし・眠りが届くマス数（core の THROW_RANGE と同じ） */
const RANGE = 10;

/** 怒っていない店主は狙わない */
const hostile = (state: GameState, e: Enemy): boolean =>
  !(
    state.floor.shop &&
    !state.floor.shop.angry &&
    state.floor.shop.keeper === e.id
  );

/** dir の方向へまっすぐ飛ばしたときに最初に当たる敵と、その距離 */
const firstInLine = (
  state: GameState,
  dir: Dir,
): { enemy: Enemy; distance: number } | undefined => {
  const step = STEPS.find((s) => s.dir === dir);
  if (!step) return undefined;
  let pos = state.hero.player.pos;
  for (let n = 1; n <= RANGE; n++) {
    if (!canStep(state, pos, step)) return undefined;
    pos = { x: pos.x + step.x, y: pos.y + step.y };
    const enemy = enemyAt(state.floor.enemies, pos);
    if (enemy)
      return hostile(state, enemy) ? { enemy, distance: n } : undefined;
  }
  return undefined;
};

/** 敵のいる方向へ向き直ってから唱える */
const aim = (
  state: GameState,
  skill: SkillKind,
  dir: Dir | undefined,
): Action | undefined => {
  if (!dir) return undefined;
  return dir === state.hero.facing
    ? { type: "skill", skill }
    : { type: "face", dir };
};

const visibleHostiles = (state: GameState): number =>
  state.floor.enemies.filter(
    (e) =>
      hostile(state, e) &&
      state.floor.visible[e.pos.y * state.floor.map.width + e.pos.x],
  ).length;

/**
 * 職業の技を使う手。体力が減れば祈り、敵が 2 体以上見えれば雷、
 * 隣の敵に追い詰められたら吹き飛ばし、一直線上に敵がいれば火の玉。
 * 満腹度を残しておけないときや使う場面でなければ undefined
 */
export const chooseSkill = (state: GameState): Action | undefined => {
  const { hp, maxHp } = state.hero.player;
  const left = (kind: SkillKind) =>
    summarizeGame(state).skills.find((s) => s.kind === kind && s.usable)
      ?.cost ?? Infinity;
  const can = (kind: SkillKind, reserve = CAST_RESERVE) =>
    state.hero.fullness - left(kind) >= reserve;
  if (hp < maxHp * PRAY_BELOW && can("pray", PRAY_RESERVE))
    return { type: "skill", skill: "pray" };
  if (visibleHostiles(state) >= 2 && can("thunder"))
    return { type: "skill", skill: "thunder" };
  const dirs = STEPS.map((s) => s.dir);
  const near = dirs.find((d) => firstInLine(state, d)?.distance === 1);
  if (hp < maxHp * GUST_BELOW && can("gust")) return aim(state, "gust", near);
  if (!can("fireball")) return undefined;
  return aim(
    state,
    "fireball",
    dirs.find((d) => firstInLine(state, d)),
  );
};
