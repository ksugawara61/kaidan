// 操作ボタンのアイコン（assets/icons/）を作る。16x16 のドット絵を下の文字の絵から描く自作のもの。
//   node apps/mobile/scripts/ui-icons.mjs
//
// 文字: W は明るい色、S は影、A は金、. は透明。描いた絵の周りに 1 ドットの黒い縁を自動で付け、
// 盤面の上の半透明のボタンでも読めるようにする。iPhone の 3 倍の画面で 32pt に出すとちょうど 1 ドットが
// 6px になるよう、最近傍で 6 倍（96px）に広げて書き出す。
// 8 方向のパッドは上向き（arrow）と右上向き（arrow-diagonal）だけを描き、画面で 90° ずつ回して使う。
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { crc32, deflateSync } from "node:zlib";

const GRID = 16;
const SCALE = 6;
const OUT = resolve(dirname(fileURLToPath(import.meta.url)), "../assets/icons");

const COLORS = {
  W: [251, 248, 238, 255],
  S: [168, 164, 190, 255],
  A: [255, 214, 74, 255],
  K: [0, 0, 0, 255],
};

const ICONS = {
  // 上へ
  arrow: [
    "................",
    "................",
    ".......WW.......",
    "......WWWW......",
    ".....WWWWWW.....",
    "....WWWWWWWW....",
    "...WWWWWWWWWW...",
    "..WWWWWWWWWWWW..",
    "..SSSSWWWWSSSS..",
    "......WWWW......",
    "......WWWW......",
    "......WWWW......",
    "......WWWW......",
    "......SSSS......",
    "................",
    "................",
  ],
  // 右上へ
  "arrow-diagonal": [
    "................",
    "................",
    "....WWWWWWWWW...",
    ".....WWWWWWWW...",
    "......WWWWWWW...",
    ".......WWWWWW...",
    "......WWWWWWW...",
    ".....WWWWWSWW...",
    "....WWWWWS.WW...",
    "...WWWWWS..SS...",
    "..WWWWWS........",
    "..SWWWS.........",
    "...SWS..........",
    "....S...........",
    "................",
    "................",
  ],
  // 待つ（砂時計）
  wait: [
    "................",
    "...AAAAAAAAAA...",
    "...SAAAAAAAAS...",
    "....W......W....",
    "....WWWWWWWW....",
    ".....WWWWWW.....",
    "......WWWW......",
    ".......WW.......",
    ".......WW.......",
    "......W..W......",
    ".....W..W.W.....",
    "....W..WWW.W....",
    "....WWWWWWWW....",
    "...AAAAAAAAAA...",
    "...SAAAAAAAAS...",
    "................",
  ],
  // 攻撃（剣）
  attack: [
    "................",
    "............WWW.",
    "...........WWWW.",
    "..........WWWS..",
    ".........WWWS...",
    "........WWWS....",
    ".......WWWS.....",
    "..A...WWWS......",
    "..AA.WWWS.......",
    "...AAWWS........",
    "....AAS.........",
    "...AAAA.........",
    "..AAS.AA........",
    ".AAS...A........",
    ".AS.............",
    "................",
  ],
  // 持ち物（袋）
  bag: [
    "................",
    "......AAAA......",
    ".....A....A.....",
    "......AAAA......",
    ".....WWWWWW.....",
    "....WWWWWWWW....",
    "...WWWWWWWWWW...",
    "..WWWWWAAWWWWW..",
    "..WWWWAAAAWWWW..",
    "..WWWWWAAWWWWW..",
    "..WWWWWWWWWWWW..",
    "..WWWWWWWWWWWW..",
    "..SWWWWWWWWWWS..",
    "...SSSSSSSSSS...",
    "................",
    "................",
  ],
  // 向き（その場で回る矢印）
  turn: [
    "................",
    "................",
    ".....WWWWW......",
    "...WWWSSSWWW.A..",
    "..WWS.....WWAA..",
    "..WS.......AAA..",
    ".WW.......AAAA..",
    ".WS.............",
    ".WS.............",
    ".WW.............",
    "..WS........S...",
    "..WWS......WS...",
    "...WWWSSSWWW....",
    ".....WWWWW......",
    "................",
    "................",
  ],
  // 降りる（下りの階段と矢印）
  descend: [
    "................",
    "..........AA....",
    "..........AA....",
    "..........AA....",
    "WWWW....AAAAAA..",
    "SSSW.....AAAA...",
    "...W......AA....",
    "...WWWW.........",
    "...SSSW.........",
    "......W.........",
    "......WWWW......",
    "......SSSW......",
    ".........W......",
    ".........WWWWWW.",
    ".........SSSSSS.",
    "................",
  ],
  // 拾う（下向きの矢印と受け皿）
  pickup: [
    "................",
    ".......AA.......",
    ".......AA.......",
    ".......AA.......",
    "....A..AA..A....",
    "....AA.AA.AA....",
    ".....AAAAAA.....",
    "......AAAA......",
    ".......AA.......",
    "................",
    "..W..........W..",
    "..W..........W..",
    "..WWWWWWWWWWWW..",
    "..SSSSSSSSSSSS..",
    "................",
    "................",
  ],
  // 技（大きなきらめきと小さなきらめき）
  skill: [
    "................",
    "......A.........",
    "......A.........",
    ".....AWA........",
    ".....AWA........",
    "..AAAWWWAAA.....",
    "....AWWWA.......",
    ".....AWA....W...",
    ".....AWA...WWW..",
    "......A...WWWWW.",
    "......A....WWW..",
    "............W...",
    "...W............",
    "..WWW...........",
    "...W............",
    "................",
  ],
};

const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type), data]);
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
};

const png = (size, rgba) => {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 6, 0, 0, 0], 8);
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
};

/** 描いた絵の周り（8 近傍）の透明なドットを黒にする */
const outline = (rows) =>
  rows.map((row, y) =>
    [...row]
      .map((c, x) => {
        if (c !== ".") return c;
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const n = rows[y + dy]?.[x + dx];
            if (n && n !== "." && n !== "K") return "K";
          }
        return ".";
      })
      .join(""),
  );

mkdirSync(OUT, { recursive: true });
for (const [name, rows] of Object.entries(ICONS)) {
  if (rows.length !== GRID || rows.some((r) => r.length !== GRID))
    throw new Error(`${name} は ${GRID}x${GRID} で描く`);
  const art = outline(rows);
  const size = GRID * SCALE;
  const rgba = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const c = COLORS[art[Math.floor(y / SCALE)][Math.floor(x / SCALE)]];
      if (c) rgba.set(c, (y * size + x) * 4);
    }
  writeFileSync(resolve(OUT, `${name}.png`), png(size, rgba));
}
console.log(`wrote ${Object.keys(ICONS).length} icons to ${OUT}`);
