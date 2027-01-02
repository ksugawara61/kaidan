import type { Actor, Dir, Enemy, EnemyKind, Floor, Pos } from "@kaidan/core";

/**
 * 2 × 2 マスを占める敵（ボス）。core の ENEMY_STATS の size と同じ。
 * 位置（pos）は左上のマスなので、絵は 2 × 2 の真ん中に、2 倍の大きさで立てる
 */
const BIG_KINDS: ReadonlySet<EnemyKind> = new Set([
  "horned-beast",
  "moss-toad",
  "frost-wolf",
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
  game: Pick<Floor, "map" | "visible">,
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

/** 敵の絵の向き。row は種類ごとの 3 段（横・正面・背面。scripts/enemy-sprites.mjs の VIEWS）の何段目か、flip は左右反転 */
export type EnemyFacingView = { row: number; flip: boolean };

/**
 * 敵が look（ふつうはプレイヤー）のほうを向くときの絵の向き。look が同じ列（ボスは占める 2 列のどちらか）で、
 * 上にいれば正面、下にいれば背面。ほか（横・斜め）は右向きの横の絵を、look が左にいれば左右反転する
 */
export const transformEnemyFacing = (
  enemy: Pick<Enemy, "kind" | "pos">,
  look: Pick<Actor, "pos">,
): EnemyFacingView => {
  const size = transformEnemyPlace(enemy).scale;
  const { x, y } = look.pos;
  const column = x >= enemy.pos.x && x < enemy.pos.x + size;
  const below = y >= enemy.pos.y + size;
  const above = y < enemy.pos.y;
  if (column && (below || above)) return { row: below ? 1 : 2, flip: false };
  return { row: 0, flip: x < enemy.pos.x };
};

/**
 * 敵が向き dir へ大技を放つ（予告中・放った手）ときに、絵を向ける先。
 * 敵の左上のマスから dir へ 3 マス先（ボスなら同じ列か、列の外のどちらかに必ず入る）
 */
export const transformAimAt = (enemy: Pick<Enemy, "pos">, dir: Dir): Pos => {
  const dx = dir.endsWith("left") ? -1 : dir.endsWith("right") ? 1 : 0;
  const dy = dir.startsWith("up") ? -1 : dir.startsWith("down") ? 1 : 0;
  return { x: enemy.pos.x + dx * 3, y: enemy.pos.y + dy * 3 };
};
