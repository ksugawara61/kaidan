import {
  hasCondition,
  shiftSpeed,
  tickConditions,
} from "#game/shared/condition/index.ts";
import {
  ALL_DIRS,
  add,
  canStep,
  DIRS,
  reaches,
  samePos,
} from "#game/shared/grid/index.ts";
import { wearSlot } from "#game/sub-domains/bag/sub-domains/wear/rules/index.ts";
import { bossTurn } from "#game/sub-domains/floor/sub-domains/boss/rules/fight/index.ts";
import {
  bigStepToward,
  wakeBoss,
} from "#game/sub-domains/floor/sub-domains/boss/rules/index.ts";
import {
  enemyCells,
  isBig,
  nearestCell,
} from "#game/sub-domains/floor/sub-domains/enemy/footprint.ts";
import { actionsThisTurn } from "#game/sub-domains/floor/sub-domains/enemy/index.ts";
import {
  abilityOf,
  afterHit,
  castMagic,
  isVisible,
  replaceEnemy,
  steal,
  wakeIfNear,
} from "#game/sub-domains/floor/sub-domains/enemy/rules/index.ts";
import { ENEMY_STATS } from "#game/sub-domains/floor/sub-domains/enemy/stats.ts";
import type { Enemy } from "#game/sub-domains/floor/sub-domains/enemy/types.ts";
import { isCalmKeeper } from "#game/sub-domains/floor/sub-domains/shop/rules/index.ts";
import type { GameState } from "#game/types.ts";
import type { Rng } from "#shared/rng/index.ts";
import { nextStepToward } from "#systems/path/path.ts";
import { damage } from "../combat/index.ts";
import {
  setPlayerHp,
  withEvents,
  withLog,
  withPause,
} from "../shared/index.ts";

export type EnemyTurnContext = {
  readonly rng: Rng;
  /** プレイヤーから今見えているマス。見えている敵だけが動く（視線は対称とみなす） */
  readonly visible: readonly boolean[];
  /** 盾による防御の上乗せ */
  readonly armor: number;
};

/** ほかの敵が占めるマス（ボスは 2 × 2 のすべて） */
const othersOf = (state: GameState, enemy: Enemy) =>
  state.floor.enemies.filter((e) => e.id !== enemy.id).flatMap(enemyCells);

/** でたらめな向きへ 1 歩よろける（壁・ほかのキャラクターがあれば動かない） */
const stagger = (state: GameState, rng: Rng, enemy: Enemy): GameState => {
  const delta = DIRS[ALL_DIRS[rng.int(0, ALL_DIRS.length - 1)] ?? "up"];
  const next = add(enemy.pos, delta);
  const blocked =
    !canStep(state.floor.map, enemy.pos, delta) ||
    samePos(next, state.hero.player.pos) ||
    othersOf(state, enemy).some((o) => samePos(o, next));
  return blocked ? state : replaceEnemy(state, { ...enemy, pos: next });
};

/** 隣のプレイヤーを殴る。こそ泥は殴る代わりに盗み、殴ったあとに特技が出ることもある */
const melee = (
  state: GameState,
  ctx: EnemyTurnContext,
  enemy: Enemy,
): GameState => {
  const { player } = state.hero;
  const lunged = withEvents(state, {
    type: "attack",
    attacker: enemy.id,
    from: nearestCell(enemy, player.pos),
    to: player.pos,
    target: player.id,
  });
  const stolen =
    abilityOf(enemy) === "steal" && !enemy.carrying
      ? steal(lunged, ctx.rng, enemy)
      : undefined;
  if (stolen) return stolen;
  const dmg = damage(ctx.rng, enemy, {
    ...player,
    def: player.def + ctx.armor,
  });
  const hurt = setPlayerHp(lunged, player.hp - dmg);
  const hit = {
    ...hurt,
    log: withLog(
      state.log,
      `${ENEMY_STATS[enemy.kind].name}の攻撃。${dmg} のダメージ。`,
    ),
  };
  // 攻撃を受けた盾は傷む
  return afterHit(wearSlot(hit, "shield"), ctx.rng, enemy);
};

/**
 * ボスが 1 回動く。隙・大技の溜め・予告（boss/rules/fight）が先で、どれでもなければ、
 * 隣にいれば殴り、離れていれば 2 × 2 のまま入れる向きへ 1 歩近づく（よろけない）
 */
const actBig = (
  start: GameState,
  ctx: EnemyTurnContext,
  enemy: Enemy,
): GameState => {
  const fought = bossTurn(start, ctx, enemy);
  if (fought.done) return fought.state;
  const { state } = fought;
  if (
    reaches(
      state.floor.map,
      nearestCell(enemy, state.hero.player.pos),
      state.hero.player.pos,
    )
  )
    return melee(state, ctx, enemy);
  const to = bigStepToward(state, enemy);
  return to ? replaceEnemy(state, { ...enemy, pos: to }) : state;
};

/**
 * 敵が 1 回動く。混乱しているか盗んだ物を持っていればよろけるだけ。
 * 隣（斜めを含む、角はまたがない）にいれば攻撃し、離れていれば魔法を撃つか、
 * 最短経路で 1 歩近づく。ボスは actBig
 */
const actOnce = (
  state: GameState,
  ctx: EnemyTurnContext,
  enemy: Enemy,
): GameState => {
  if (isBig(enemy)) return actBig(state, ctx, enemy);
  if (hasCondition(enemy, "confused") || enemy.carrying)
    return stagger(state, ctx.rng, enemy);
  const { map } = state.floor;
  const { player } = state.hero;
  if (reaches(map, enemy.pos, player.pos)) return melee(state, ctx, enemy);
  const cast = castMagic(state, ctx, enemy);
  if (cast) return cast;
  const others = othersOf(state, enemy);
  const next = nextStepToward(map, enemy.pos, player.pos, (p) =>
    others.some((o) => samePos(o, p)),
  );
  return next && !samePos(next, player.pos)
    ? replaceEnemy(state, { ...enemy, pos: next })
    : state;
};

/** 動ける所にいる敵か。ボスは大部屋のどこにいても追う（視界の外へ離れても止まらない） */
const inPlay = (state: GameState, ctx: EnemyTurnContext, enemy: Enemy) =>
  isBig(enemy) || isVisible(state, ctx.visible, enemy);

/**
 * id の敵の手番。状態異常を 1 減らし、起きて見えていれば（ボスは見えていなくても）速さの分だけ動く。
 * 何か起きた（攻撃した・魔法を撃った）なら、その後に区切りを置く
 */
const actEnemy = (
  start: GameState,
  ctx: EnemyTurnContext,
  id: number,
): GameState => {
  const before = start.floor.enemies.find((e) => e.id === id);
  if (!before) return start;
  const wake = isBig(before) ? wakeBoss : wakeIfNear;
  const woke = wake(start, tickConditions(before).actor);
  const enemy = woke.floor.enemies.find((e) => e.id === id);
  if (!enemy || !inPlay(woke, ctx, enemy)) return woke;
  if (hasCondition(enemy, "sleep") || isCalmKeeper(woke, enemy)) return woke;
  const speed = shiftSpeed(ENEMY_STATS[enemy.kind].speed, enemy);
  const turn = actionsThisTurn(enemy.energy, speed);
  let state = replaceEnemy(woke, { ...enemy, energy: turn.energy });
  for (let n = 0; n < turn.actions && state.hero.player.hp > 0; n++) {
    const current = state.floor.enemies.find((e) => e.id === id);
    if (current) state = actOnce(state, ctx, current);
  }
  // 攻撃した敵は 1 体ずつ見せる
  return withPause(state);
};

/**
 * 敵が 1 体ずつ順に動く。速さ（鈍足・倍速でずれる）に応じて 1 ターンに 0〜2 回動き、
 * 余った力は次のターンに持ち越す。見えていない敵・眠っている敵は力もためない。
 * 状態異常はどの敵も 1 ずつ減る
 */
export const enemiesAct = (
  start: GameState,
  ctx: EnemyTurnContext,
): GameState =>
  start.floor.enemies.reduce(
    (state, { id }) => actEnemy(state, ctx, id),
    start,
  );
