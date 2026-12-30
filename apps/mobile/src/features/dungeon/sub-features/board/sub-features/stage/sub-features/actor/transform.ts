import type { Enemy, EnemyKind, GameState } from "@kaidan/core";

/**
 * 2 × 2 マスを占める敵（ボス）。core の ENEMY_STATS の size と同じ。
 * 位置（pos）は左上のマスなので、絵は 2 × 2 の真ん中に、2 倍の大きさで立てる
 */
const BIG_KINDS: ReadonlySet<EnemyKind> = new Set([
  "horned-beast",
  "ash-dragon",
]);

/** 敵を立てる位置（マス単位、0.5 刻み）と、板の大きさの倍率 */
export type ActorPlaceView = { x: number; y: number; scale: number };

/** 敵を立てる位置と大きさ。ふつうの敵はそのマスに等倍で、ボスは 2 × 2 の真ん中に 2 倍で立てる */
export const transformEnemyPlace = (
  enemy: Pick<Enemy, "kind" | "pos">,
): ActorPlaceView => {
  const scale = BIG_KINDS.has(enemy.kind) ? 2 : 1;
  const half = (scale - 1) / 2;
  return { x: enemy.pos.x + half, y: enemy.pos.y + half, scale };
};

/** 敵が見えているか。占めるマスのどれかが見えていれば見える */
export const transformEnemySeen = (
  enemy: Pick<Enemy, "kind" | "pos">,
  game: Pick<GameState, "map" | "visible">,
): boolean => {
  const size = transformEnemyPlace(enemy).scale;
  return Array.from({ length: size * size }).some(
    (_, i) =>
      game.visible[
        (enemy.pos.y + Math.floor(i / size)) * game.map.width +
          enemy.pos.x +
          (i % size)
      ] === true,
  );
};
