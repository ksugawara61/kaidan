// ボスのドット絵（assets/sprites/bosses.png）を作る。
//   node apps/mobile/scripts/boss-sprites.mjs
//
// 1 コマ 64x64（ふつうの敵の 32x32 の 4 倍の広さ）で、横に 8 コマ（待機 2・歩き 4・攻撃 2）、縦にボスを BOSSES の順に
// 3 段ずつ（横・正面・背面。敵の絵と同じ VIEWS の順）並べる。
// 描き方は敵の絵（enemy-sprites.mjs）と同じで、骨組みは scripts/enemies/rigs/boss.mjs にある。
// ボスを足すときは BOSSES の末尾に足し、src/shared/features/sprite/transform.ts の BOSS_ROWS に種類を、SHEETS.bosses.rows に 3 段を足す
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { POSES } from "./enemies/poses.mjs";
import { ashDragon, hornedBeast } from "./enemies/rigs/boss.mjs";
import { mossToad } from "./enemies/rigs/toad.mjs";
import { frostWolf } from "./enemies/rigs/wolf.mjs";
import { paint, writeSheet } from "./pixel-art.mjs";

const SIZE = 64;

const OUT = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../assets/sprites/bosses.png",
);

/** 種類の順。アプリの BOSS_ROWS と同じ順に並べる */
const BOSSES = {
  "horned-beast": hornedBeast,
  "ash-dragon": ashDragon,
  "moss-toad": mossToad,
  "frost-wolf": frostWolf,
};

/** 1 体の 3 段の向き。横向きは関数そのもの、正面・背面は .front・.back */
const VIEWS = [(f) => f, (f) => f.front, (f) => f.back];

writeSheet(
  OUT,
  Object.values(BOSSES).flatMap((figure) =>
    VIEWS.map((view) => ({
      cells: POSES.map((pose) => paint(view(figure)(pose), SIZE)),
    })),
  ),
  POSES.length,
  1,
  SIZE,
);
