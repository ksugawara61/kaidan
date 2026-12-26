// 1 面（道中）を Tiled のマップ（assets/stages/road-1.json）として書き出す。
//   node apps/dochu/scripts/stage.mjs
//
// 書き出した JSON は Tiled で開いて直せる（タイルセットは ../sprites/tiles.png を埋め込み）。
// 直したあとはこのスクリプトを流さず、JSON をそのまま使う。ここでは最初の形を文字の絵で決める。
//   # 地面（上が草、下が土に自動で分ける）  S 石垣  = 木の橋  R 瓦屋根  W 白壁  : 石段
//   v 草むら  L 石灯籠（2 段）  f 竹の柵  * 花  F のぼり旗（2 段）  | 橋脚  , 小石   （飾り）
//   P 主人公  T 化け狸  o 小判  G 鳥居（ゴール）                                   （置き物）
import { writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const OUT = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../assets/stages/road-1.json",
);

// prettier-ignore
const ROWS = [
  "................................................................................................................................",
  "................................................................................................................................",
  "................................................................................................................................",
  "................................................................................................................................",
  "................................................................................................................................",
  "..............................o.o.o..........................o.o.o..............................................................",
  "...........................................T...............................o..o..o..............................................",
  "........................................SSSSSS.........................T.......................o.o.o...........o..o.............",
  "..................o.o..................SSSSSSS..............RRRRRR...======........T..........RRRRRR............................",
  "...........................T..........SSSSSSSS..............WWWWWW............................WWWWWW...::.........T.SSSS........",
  "..P....F.......vL.*....v...f.f...F...SSSSSSSSS..v.L......T..WWWWWWv.|....|...vv.L....*..v.....WWWWWW..::::..vL.*....SSSS.F...G..",
  "######################################SSSSSSSSS######....##########...........###########....#######################SSSS...#####",
  "######################################SSSSSSSSS######....##########...........###########....#######################SSSS...#####",
  "######################################SSSSSSSSS######....##########...........###########....#######################SSSS...#####",
];

const SOLID = { "#": 0, S: 3, "=": 4, R: 5, W: 6, ":": 7 };
const DECOR = { v: 9, f: 12, "*": 13, "|": 8, ",": 16 };
const TALL = { L: [10, 11], F: [14, 15] };
const OBJECTS = { P: "player", T: "tanuki", o: "koban", G: "goal" };
const T = 16;
const [width, height] = [ROWS[0].length, ROWS.length];
if (ROWS.some((r) => r.length !== width))
  throw new Error("行の長さがそろっていません");

const at = (x, y) => ROWS[y]?.[x] ?? ".";
const ground = [];
const decor = Array(width * height).fill(0);
const objects = [];
ROWS.forEach((row, y) =>
  [...row].forEach((c, x) => {
    if (c === "#") ground.push(at(x, y - 1) === "#" ? 2 : 1);
    else ground.push(c in SOLID ? SOLID[c] : 0);
    if (c in DECOR) decor[y * width + x] = DECOR[c];
    if (c in TALL) {
      decor[(y - 1) * width + x] = TALL[c][0];
      decor[y * width + x] = TALL[c][1];
    }
    if (c in OBJECTS)
      objects.push({
        id: objects.length + 1,
        class: OBJECTS[c],
        name: "",
        // 点のオブジェクトとして足元（マスの下辺の中央）に置く
        point: true,
        x: x * T + T / 2,
        y: (y + 1) * T,
        width: 0,
        height: 0,
        rotation: 0,
        visible: true,
      });
  }),
);

const layer = (id, name, data) => ({
  id,
  name,
  type: "tilelayer",
  x: 0,
  y: 0,
  width,
  height,
  opacity: 1,
  visible: true,
  data,
});

const map = {
  type: "map",
  version: "1.10",
  tiledversion: "1.11.2",
  orientation: "orthogonal",
  renderorder: "right-down",
  infinite: false,
  width,
  height,
  tilewidth: T,
  tileheight: T,
  nextlayerid: 4,
  nextobjectid: objects.length + 1,
  tilesets: [
    {
      firstgid: 1,
      name: "tiles",
      image: "../sprites/tiles.png",
      imagewidth: 128,
      imageheight: 32,
      tilewidth: T,
      tileheight: T,
      tilecount: 16,
      columns: 8,
      margin: 0,
      spacing: 0,
    },
  ],
  layers: [
    // 最初のタイル層が当たりのある地形（@kaidan/dochu-core の parseTiled が読む）
    layer(1, "地形", ground),
    layer(2, "飾り", decor),
    {
      id: 3,
      name: "置き物",
      type: "objectgroup",
      x: 0,
      y: 0,
      opacity: 1,
      visible: true,
      draworder: "topdown",
      objects,
    },
  ],
};
writeFileSync(OUT, `${JSON.stringify(map)}\n`);
console.log(`wrote ${OUT} (${width}x${height}, ${objects.length} objects)`);
