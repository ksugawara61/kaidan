import { ENEMY_STATS } from "../../domain/enemy/enemies.ts";
import { index, reaches, samePos } from "../../domain/grid/grid.ts";
import type { Rng } from "../../domain/rng/rng.ts";
import type { Actor, Enemy, FloorMap, Pos } from "../../domain/state/types.ts";
import { nextStepToward } from "../../systems/path/path.ts";
import { damage, withLog } from "./combat.ts";

export type EnemyTurnInput = {
  readonly rng: Rng;
  readonly map: FloorMap;
  /** プレイヤーから今見えているマス。見えている敵だけが動く（視線は対称とみなす） */
  readonly visible: readonly boolean[];
  readonly player: Actor;
  readonly enemies: readonly Enemy[];
  readonly log: readonly string[];
};

export type EnemyTurnResult = {
  readonly player: Actor;
  readonly enemies: Enemy[];
  readonly log: string[];
};

/** 敵が 1 体ずつ順に動く。隣（斜めを含む、角はまたがない）にいれば攻撃し、そうでなければ最短経路で 1 歩近づく */
export const enemiesAct = (input: EnemyTurnInput): EnemyTurnResult => {
  const { rng, map, visible, enemies } = input;
  let player = input.player;
  let log = [...input.log];
  const moved: Enemy[] = [];
  enemies.forEach((enemy, i) => {
    if (player.hp <= 0 || !visible[index(map, enemy.pos)]) {
      moved.push(enemy);
      return;
    }
    if (reaches(map, enemy.pos, player.pos)) {
      const dmg = damage(rng, enemy, player);
      player = { ...player, hp: player.hp - dmg };
      log = withLog(
        log,
        `${ENEMY_STATS[enemy.kind].name}の攻撃。${dmg} のダメージ。`,
      );
      moved.push(enemy);
      return;
    }
    const others: Pos[] = [...moved, ...enemies.slice(i + 1)].map((e) => e.pos);
    const next = nextStepToward(map, enemy.pos, player.pos, (p) =>
      others.some((o) => samePos(o, p)),
    );
    moved.push(
      next && !samePos(next, player.pos) ? { ...enemy, pos: next } : enemy,
    );
  });
  return { player, enemies: moved, log };
};
