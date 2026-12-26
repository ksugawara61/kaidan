import {
  hasCondition,
  shiftSpeed,
  tickConditions,
} from "../../domain/condition/conditions.ts";
import { actionsThisTurn, ENEMY_STATS } from "../../domain/enemy/enemies.ts";
import {
  ALL_DIRS,
  add,
  canStep,
  DIRS,
  index,
  reaches,
  samePos,
} from "../../domain/grid/grid.ts";
import type { Rng } from "../../domain/rng/rng.ts";
import type { Actor, Enemy, FloorMap, Pos } from "../../domain/state/types.ts";
import { nextStepToward } from "../../systems/path/path.ts";
import { damage, withLog } from "../combat/combat.ts";

export type EnemyTurnInput = {
  readonly rng: Rng;
  readonly map: FloorMap;
  /** プレイヤーから今見えているマス。見えている敵だけが動く（視線は対称とみなす） */
  readonly visible: readonly boolean[];
  readonly player: Actor;
  /** 盾による防御の上乗せ */
  readonly armor: number;
  readonly enemies: readonly Enemy[];
  readonly log: readonly string[];
};

export type EnemyTurnResult = {
  readonly player: Actor;
  readonly enemies: Enemy[];
  readonly log: string[];
};

type Board = { player: Actor; log: string[] };

/** 混乱した敵はでたらめな向きへ 1 歩よろける（壁・ほかのキャラクターがあれば動かない） */
const stagger = (
  input: EnemyTurnInput,
  enemy: Enemy,
  others: readonly Pos[],
): Enemy => {
  const delta = DIRS[ALL_DIRS[input.rng.int(0, ALL_DIRS.length - 1)] ?? "up"];
  const next = add(enemy.pos, delta);
  const blocked =
    !canStep(input.map, enemy.pos, delta) ||
    samePos(next, input.player.pos) ||
    others.some((o) => samePos(o, next));
  return blocked ? enemy : { ...enemy, pos: next };
};

/**
 * 敵が 1 回動く。混乱していればよろけるだけ。隣（斜めを含む、角はまたがない）にいれば攻撃し、
 * そうでなければ最短経路で 1 歩近づく。others はほかの敵の位置
 */
const actOnce = (
  input: EnemyTurnInput,
  board: Board,
  enemy: Enemy,
  others: readonly Pos[],
): Enemy => {
  const { rng, map } = input;
  const { player } = board;
  if (hasCondition(enemy, "confused")) return stagger(input, enemy, others);
  if (reaches(map, enemy.pos, player.pos)) {
    const dmg = damage(rng, enemy, {
      ...player,
      def: player.def + input.armor,
    });
    board.player = { ...player, hp: player.hp - dmg };
    board.log = withLog(
      board.log,
      `${ENEMY_STATS[enemy.kind].name}の攻撃。${dmg} のダメージ。`,
    );
    return enemy;
  }
  const next = nextStepToward(map, enemy.pos, player.pos, (p) =>
    others.some((o) => samePos(o, p)),
  );
  return next && !samePos(next, player.pos) ? { ...enemy, pos: next } : enemy;
};

/**
 * 敵が 1 体ずつ順に動く。速さ（鈍足・倍速でずれる）に応じて 1 ターンに 0〜2 回動き、
 * 余った力は次のターンに持ち越す。見えていない敵・眠っている敵は力もためない。
 * 状態異常はどの敵も 1 ずつ減る
 */
export const enemiesAct = (input: EnemyTurnInput): EnemyTurnResult => {
  const { map, visible, enemies } = input;
  const board: Board = { player: input.player, log: [...input.log] };
  const moved: Enemy[] = [];
  enemies.forEach((before, i) => {
    const enemy = tickConditions(before).actor;
    if (!visible[index(map, enemy.pos)] || hasCondition(before, "sleep")) {
      moved.push(enemy);
      return;
    }
    const speed = shiftSpeed(ENEMY_STATS[enemy.kind].speed, enemy);
    const turn = actionsThisTurn(enemy.energy, speed);
    let current: Enemy = { ...enemy, energy: turn.energy };
    const others = [...moved, ...enemies.slice(i + 1)].map((e) => e.pos);
    for (let n = 0; n < turn.actions && board.player.hp > 0; n++) {
      current = actOnce(input, board, current, others);
    }
    moved.push(current);
  });
  return { player: board.player, enemies: moved, log: board.log };
};
