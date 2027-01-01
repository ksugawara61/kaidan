import { hasCondition } from "../../domain/game/shared/condition/index.ts";
import { add, DIRS, samePos } from "../../domain/game/shared/grid/index.ts";
import { equippedGear } from "../../domain/game/sub-domains/bag/index.ts";
import {
  BOSS_KITS,
  BOSS_MOVES,
  BOSS_TEMPO,
  freshBoss,
} from "../../domain/game/sub-domains/floor/sub-domains/boss/index.ts";
import { movePower } from "../../domain/game/sub-domains/floor/sub-domains/boss/parts.ts";
import type {
  BossState,
  Telegraph,
} from "../../domain/game/sub-domains/floor/sub-domains/boss/types.ts";
import {
  cellsAt,
  nearestCell,
} from "../../domain/game/sub-domains/floor/sub-domains/enemy/footprint.ts";
import { ENEMY_STATS } from "../../domain/game/sub-domains/floor/sub-domains/enemy/stats.ts";
import type { Enemy } from "../../domain/game/sub-domains/floor/sub-domains/enemy/types.ts";
import type { GameState } from "../../domain/game/types.ts";
import type { Rng } from "../../domain/shared/rng/index.ts";
import { damage } from "../combat/index.ts";
import { setPlayerHp, withBoss, withEvents, withLog } from "../shared/index.ts";
import { wearSlot } from "../wear/index.ts";
import { chargePath, moveArea } from "./moves.ts";

/** ボスの手番で使う乱数と、盾による防御の上乗せ */
export type BossContext = { readonly rng: Rng; readonly armor: number };

/** ボスの手番の結果。done ならその回の行動は終わり（ふつうの攻撃・移動をしない） */
export type BossTurn = { readonly state: GameState; readonly done: boolean };

const nameOf = (boss: Enemy): string => ENEMY_STATS[boss.kind].name;

/** 大技が当たった。ボスの攻撃力の power % で殴る */
const strike = (
  state: GameState,
  ctx: BossContext,
  boss: Enemy,
  telegraph: Telegraph,
): GameState => {
  const { player } = state.hero;
  const def = BOSS_MOVES[telegraph.move];
  // 部位を壊していれば、その部位を使う大技は弱まる
  const power = movePower(
    state.floor.boss,
    boss.kind,
    telegraph.move,
    def.power,
  );
  const atk = Math.round((boss.atk * power) / 100);
  const guard = { ...player, def: player.def + ctx.armor };
  const raw = damage(ctx.rng, { ...boss, atk }, guard);
  // 岩角の盾は突進を、灰竜の盾は火の息を半分（切り上げ）に抑える
  const shield = equippedGear(state.bag.inventory, state.bag.equipment.shield);
  const dmg = shield?.guards === telegraph.move ? Math.ceil(raw / 2) : raw;
  const hit = withEvents(state, {
    type: "attack",
    attacker: boss.id,
    from: nearestCell(boss, player.pos),
    to: player.pos,
    target: player.id,
  });
  const hurt = {
    ...setPlayerHp(hit, player.hp - dmg),
    log: withLog(
      state.log,
      `${nameOf(boss)}の攻撃。${def.name}で ${dmg} のダメージ。`,
    ),
  };
  // 大技を受けた盾も傷む
  return wearSlot(hurt, "shield");
};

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
  const result =
    telegraph.move === "charge"
      ? charge(state, ctx, boss, telegraph)
      : {
          hit: telegraph.cells.some((c) => samePos(c, state.hero.player.pos)),
          state,
        };
  const struck =
    result.hit && telegraph.move !== "charge"
      ? strike(state, ctx, boss, telegraph)
      : result.state;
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
  const ready = (BOSS_KITS[boss.kind] ?? [])
    .map((move) => ({ move, ...moveArea(state, boss, move) }))
    .filter((m) => m.cells.some((c) => samePos(c, state.hero.player.pos)));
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
