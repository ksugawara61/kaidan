// 敵のドット絵（assets/sprites/enemies.png）を作る。
//   node apps/mobile/scripts/enemy-sprites.mjs
//
// 1 コマ 32x32 で、横に 8 コマ（待機 2・歩き 4・攻撃 2）、縦に敵の種類を ENEMIES の順に 3 段ずつ並べる。
// 3 段は 横（右向き）・正面・背面の順（VIEWS）。盤面では、プレイヤーと同じ列で上にいれば正面、下にいれば背面、
// ほか（横・斜め）は横向きをプレイヤーのいる側へ左右反転して向ける。
// 正面・背面をまだ描いていない敵は、その 2 段にも横向きを置く。
// 見た目は Dungeon Crawl のタイルを手本にした（等身・彩度を抑えた色・毛並みや鎖帷子の模様）。絵は取り込まず、部品から描く。
//
// 作りは scripts/enemies/ にある。
//   materials.mjs  色（ramp）と模様（texture）
//   poses.mjs      8 コマの動き
//   gear.mjs       手足の形・目・武器・左手の物
//   heads.mjs      人型の頭
//   rigs/          骨組み。humanoid（人型）・quadruped（四つ足）・crawler（虫・蜘蛛）・floater（羽・不定形・霊）
//   kinds/         敵ごとに骨組みへ色・大きさ・頭・持ち物を渡したもの
//
// 敵を 1 体足すとき
//   1. kinds/ に、合う骨組みへ色や部品を渡した 1 行を足す（新しい姿なら rigs/ に骨組みを、人型なら heads.mjs に頭を足す）
//   2. 下の ENEMIES の末尾に足す（途中に入れると、アプリの段の番号がずれる）
//   3. このスクリプトを流し、src/shared/features/sprite/transform.ts の ENEMY_ROWS に種類を、SHEETS.enemies.rows に 3 段を足す
//   4. core の敵の種類（EnemyKind）・能力と合わせて PR にし、VRT の画像を更新する
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  bat,
  jelly,
  rat,
  rustbug,
  sleeper,
  wraith,
} from "./enemies/kinds/beasts.mjs";
import {
  berserker,
  brute,
  goblin,
  knight,
  mage,
  orc,
  shopkeeper,
  sorcerer,
  thief,
} from "./enemies/kinds/humanoids.mjs";
import { POSES } from "./enemies/poses.mjs";
import { paint, writeSheet } from "./pixel-art.mjs";

const OUT = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../assets/sprites/enemies.png",
);

/** 種類の順。アプリの src/shared/features/sprite/transform.ts の ENEMY_ROWS と同じ順に並べる */
const ENEMIES = {
  rat,
  goblin,
  orc,
  bat,
  jelly,
  thief,
  rustbug,
  mage,
  sleeper,
  wraith,
  brute,
  berserker,
  sorcerer,
  knight,
  shopkeeper,
};

/** 1 種類の 3 段の向き。アプリの src/shared/features/sprite/transform.ts の FACING_ROWS と同じ順 */
const VIEWS = ["side", "front", "back"];

writeSheet(
  OUT,
  Object.values(ENEMIES).flatMap((figure) =>
    VIEWS.map((view) => {
      // 骨組みが { side, front, back } を返すものは向きごとに、関数 1 つのものは横向きだけ
      const draw = typeof figure === "function" ? figure : figure[view];
      return { cells: POSES.map((pose) => paint(draw(pose))) };
    }),
  ),
  POSES.length,
);
