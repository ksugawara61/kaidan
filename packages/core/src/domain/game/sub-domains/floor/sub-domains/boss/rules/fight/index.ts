import { withBoss, withLog } from "#game/rules/shared/index.ts";
import { hasCondition } from "#game/shared/condition/index.ts";
import { add, DIRS, samePos } from "#game/shared/grid/index.ts";
import {
  BOSS_MOVES,
  BOSS_TEMPO,
  freshBoss,
} from "#game/sub-domains/floor/sub-domains/boss/index.ts";
import type {
  BossState,
  Telegraph,
} from "#game/sub-domains/floor/sub-domains/boss/types.ts";
import { cellsAt } from "#game/sub-domains/floor/sub-domains/enemy/footprint.ts";
import { ENEMY_STATS } from "#game/sub-domains/floor/sub-domains/enemy/stats.ts";
import type { Enemy } from "#game/sub-domains/floor/sub-domains/enemy/types.ts";
import type { GameState } from "#game/types.ts";
import type { Rng } from "#shared/rng/index.ts";
import { strike } from "../blow/index.ts";
import { leapTo } from "../leap/index.ts";
import { chargePath, movesInReach } from "./moves.ts";

/** ボスの手番で使う乱数と、盾による防御の上乗せ */
export type BossContext = { readonly rng: Rng; readonly armor: number };

/** ボスの手番の結果。done ならその回の行動は終わり（ふつうの攻撃・移動をしない） */
export type BossTurn = { readonly state: GameState; readonly done: boolean };

const nameOf = (boss: Enemy): string => ENEMY_STATS[boss.kind].name;

/**
 * 突進する。予告した向きへ、プレイヤーにぶつかるか壁の手前まで進む。
 * ぶつかればその手前で止まって殴り、ぶつからなければ壁に激突する（外れ）
 */
const charge = (
  state: GameState,
  ctx: BossContext,
  boss: Enemy,
  telegraph: Telegraph,
): { state: GameState; hit: boolean } => {
  let pos = boss.pos;
  for (const next of chargePath(state, boss, telegraph.dir)) {
    if (cellsAt(boss, next).some((c) => samePos(c, state.hero.player.pos)))
      break;
    pos = next;
  }
  const moved = { ...boss, pos };
  const placed = {
    ...state,
    floor: {
      ...state.floor,
      enemies: state.floor.enemies.map((e) => (e.id === boss.id ? moved : e)),
    },
  };
  // 止まった所の 1 つ先にプレイヤーがいれば、ぶつかった
  const ahead = add(pos, DIRS[telegraph.dir]);
  const hit = cellsAt(boss, ahead).some((c) =>
    samePos(c, state.hero.player.pos),
  );
  return {
    state: hit ? strike(placed, ctx, moved, telegraph) : placed,
    hit,
  };
};

/** 飛びかかる。予告した所（target）へ跳んで着地し、赤い床にプレイヤーが残っていれば殴る */
const pounce = (
  state: GameState,
  ctx: BossContext,
  boss: Enemy,
  telegraph: Telegraph,
): { state: GameState; hit: boolean } => {
  const { state: placed, boss: landed } = leapTo(state, boss, telegraph.target);
  const hit = telegraph.cells.some((c) => samePos(c, state.hero.player.pos));
  return {
    state: hit ? strike(placed, ctx, landed, telegraph) : placed,
    hit,
  };
};

/** 予告した大技を放つ。外れたらボスに隙ができ（stun 手動けない）、どちらでも次の大技まで間をあける */
const unleash = (
  state: GameState,
  ctx: BossContext,
  boss: Enemy,
  fight: BossState,
): GameState => {
  const { telegraph } = fight;
  if (!telegraph) return state;
  const def = BOSS_MOVES[telegraph.move];
  const moving =
    telegraph.move === "charge"
      ? charge
      : telegraph.move === "pounce"
        ? pounce
        : undefined;
  const result = moving
    ? moving(state, ctx, boss, telegraph)
    : {
        hit: telegraph.cells.some((c) => samePos(c, state.hero.player.pos)),
        state,
      };
  const struck =
    result.hit && !moving ? strike(state, ctx, boss, telegraph) : result.state;
  const tempo = fight.enraged ? BOSS_TEMPO.enraged : BOSS_TEMPO.calm;
  const { telegraph: _done, ...rest } = fight;
  return withBoss(
    result.hit
      ? struck
      : {
          ...struck,
          log: withLog(struck.log, def.miss.replace("{name}", nameOf(boss))),
        },
    {
      ...rest,
      cooldown: tempo.cooldown,
      stunned: result.hit ? 0 : def.stun,
      // 外した大技の部位がむき出しになる（隙のあいだに殴ると傷む）
      exposed: telegraph.move,
    },
  );
};

/** 届くところにプレイヤーがいる大技を、chance % で予告する。予告しなければ undefined */
const warn = (
  state: GameState,
  ctx: BossContext,
  boss: Enemy,
  fight: BossState,
): GameState | undefined => {
  const tempo = fight.enraged ? BOSS_TEMPO.enraged : BOSS_TEMPO.calm;
  const ready = movesInReach(state, boss);
  const pick = ready[ctx.rng.int(0, Math.max(0, ready.length - 1))];
  if (!pick || ctx.rng.int(1, 100) > tempo.chance) return undefined;
  const def = BOSS_MOVES[pick.move];
  const telegraph = { ...pick, wait: def.windup };
  return withBoss(
    {
      ...state,
      log: withLog(state.log, def.warn.replace("{name}", nameOf(boss))),
    },
    { ...fight, telegraph },
  );
};

/** 体力が半分を切ったら怒る（一度だけ） */
const rage = (state: GameState, boss: Enemy, fight: BossState): BossTurn => {
  if (fight.enraged || boss.hp * 2 >= boss.maxHp)
    return { state: withBoss(state, fight), done: false };
  return {
    state: withBoss(
      { ...state, log: withLog(state.log, `${nameOf(boss)}は怒り狂った！`) },
      { ...fight, enraged: true },
    ),
    done: false,
  };
};

/**
 * ボスの 1 回の行動のうち、大技にかかわる所。隙があれば動かず、予告中なら溜めて放ち、
 * 封印されていなくて間があいていれば、届く大技を予告する。どれでもなければ done は false で、
 * ふつうに殴るか近づく
 */
export const bossTurn = (
  state: GameState,
  ctx: BossContext,
  boss: Enemy,
): BossTurn => {
  const raged = rage(state, boss, state.floor.boss ?? freshBoss());
  const fight = raged.state.floor.boss ?? freshBoss();
  const at = raged.state;
  if (fight.stunned > 0)
    return {
      state: withBoss(at, { ...fight, stunned: fight.stunned - 1 }),
      done: true,
    };
  const { telegraph } = fight;
  if (telegraph && telegraph.wait > 1)
    return {
      state: withBoss(at, {
        ...fight,
        telegraph: { ...telegraph, wait: telegraph.wait - 1 },
      }),
      done: true,
    };
  if (telegraph) return { state: unleash(at, ctx, boss, fight), done: true };
  if (hasCondition(boss, "sealed") || fight.cooldown > 0)
    return {
      state: withBoss(at, {
        ...fight,
        cooldown: Math.max(0, fight.cooldown - 1),
      }),
      done: false,
    };
  const warned = warn(at, ctx, boss, fight);
  return warned ? { state: warned, done: true } : { state: at, done: false };
};
