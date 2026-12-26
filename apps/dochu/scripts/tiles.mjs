// 地形のタイル（assets/sprites/tiles.png）を作る。1 枚 16x16 を横 8 枚 x 2 段に並べる。
//   node apps/dochu/scripts/tiles.mjs
//
// 番号は Tiled の gid と同じで、左上から 1, 2, … と数える。
// 1 段目（1〜8）は足場（主人公が乗れる・ぶつかる）、2 段目（9〜16）は飾り（当たりなし、「飾り」の層に置く）。
//   1 草の地面  2 土  3 石垣  4 木の橋  5 瓦屋根  6 白壁  7 石段  8 木の柱
//   9 草むら  10 石灯籠の上  11 石灯籠の下  12 竹の柵  13 花  14 のぼり旗の上  15 のぼり旗の下  16 小石
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { canvas, hex, random, writePng } from "./canvas.mjs";

const OUT = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../assets/sprites/tiles.png",
);
const T = 16;
const sheet = canvas(T * 8, T * 2);
const C = {
  ink: hex("#1a1018"),
  grass: [hex("#2d5a27"), hex("#4f8a32"), hex("#86c23e"), hex("#c8ec6a")],
  dirt: [hex("#3b2418"), hex("#5e3a22"), hex("#80522e"), hex("#a87244")],
  stone: [hex("#2e2e3a"), hex("#555564"), hex("#7c7c8c"), hex("#a8a8b4")],
  wood: [hex("#3a2214"), hex("#6a3e20"), hex("#94602e"), hex("#c48a48")],
  roof: [hex("#1c2230"), hex("#2e3a52"), hex("#4a5a7a"), hex("#7a8aaa")],
  plaster: [hex("#8a8274"), hex("#c8c0ae"), hex("#e8e2d0"), hex("#fffbea")],
  bamboo: [hex("#3a4a18"), hex("#6a8a28"), hex("#9cc040"), hex("#d4e878")],
  red: [hex("#5a1414"), hex("#a02020"), hex("#d83a2a"), hex("#ff8a5a")],
  white: hex("#f4f0e4"),
  flower: [hex("#e84a7a"), hex("#ffd04a")],
};

/** n 番（1 から）のタイルの左上に原点を置いて塗る */
const tile = (n, draw) => {
  const ox = ((n - 1) % 8) * T;
  const oy = Math.floor((n - 1) / 8) * T;
  const set = (x, y, c) =>
    x >= 0 && x < T && y >= 0 && y < T && sheet.set(ox + x, oy + y, c);
  const fill = (x0, y0, x1, y1, c) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, c);
  };
  draw({ set, fill, rnd: random(n * 7919) });
};

/** 土の粒。上下左右につないで並べても継ぎ目が出ないよう、端も同じ密度にする */
const soil = ({ set, fill, rnd }, y0) => {
  fill(0, y0, 15, 15, C.dirt[1]);
  for (let i = 0; i < 34; i++) {
    const [x, y] = [Math.floor(rnd() * 16), y0 + Math.floor(rnd() * (16 - y0))];
    set(x, y, rnd() < 0.5 ? C.dirt[0] : C.dirt[2]);
  }
  for (let i = 0; i < 4; i++) {
    const [x, y] = [
      Math.floor(rnd() * 15),
      y0 + 2 + Math.floor(rnd() * (13 - y0)),
    ];
    set(x, y, C.dirt[3]);
    set(x + 1, y, C.dirt[2]);
    set(x, y + 1, C.dirt[0]);
  }
};

// 1 草の地面: 上 5 ピクセルが草、下は土。草の縁はぎざぎざに垂らす
tile(1, (t) => {
  soil(t, 0);
  const { set, fill, rnd } = t;
  fill(0, 0, 15, 3, C.grass[1]);
  for (let x = 0; x < 16; x++) {
    const drop = 3 + Math.floor(rnd() * 3);
    for (let y = 3; y <= drop; y++) set(x, y, C.grass[y === drop ? 0 : 1]);
    set(x, 0, C.grass[x % 3 === 0 ? 3 : 2]);
    if (rnd() < 0.4) set(x, 1, C.grass[2]);
  }
});

// 2 土
tile(2, (t) => soil(t, 0));

// 3 石垣: 互い違いに積んだ石。石ごとに左上を明るく、右下を暗く
tile(3, ({ set, fill }) => {
  fill(0, 0, 15, 15, C.stone[0]);
  const stones = [
    [0, 0, 6, 4],
    [8, 0, 15, 4],
    [-4, 6, 3, 10],
    [5, 6, 11, 10],
    [13, 6, 19, 10],
    [0, 12, 6, 15],
    [8, 12, 15, 15],
  ];
  stones.forEach(([x0, y0, x1, y1]) => {
    fill(x0, y0, x1, y1, C.stone[2]);
    for (let x = x0; x <= x1; x++) set(x, y0, C.stone[3]);
    for (let y = y0; y <= y1; y++) set(x0, y, C.stone[3]);
    for (let x = x0 + 1; x <= x1; x++) set(x, y1, C.stone[1]);
    for (let y = y0 + 1; y <= y1; y++) set(x1, y, C.stone[1]);
  });
});

// 4 木の橋: 板を縦に並べ、上に欄干の横木
tile(4, ({ set, fill }) => {
  fill(0, 0, 15, 6, C.wood[2]);
  for (let x = 0; x < 16; x += 4)
    for (let y = 0; y <= 6; y++) set(x, y, C.wood[0]);
  for (let x = 0; x < 16; x++) {
    set(x, 0, C.wood[3]);
    set(x, 6, C.wood[0]);
    set(x, 7, C.ink);
  }
  [2, 10].forEach((x) => set(x, 3, C.wood[1]));
});

// 5 瓦屋根: 丸瓦の列と、下の影
tile(5, ({ set, fill }) => {
  fill(0, 0, 15, 15, C.roof[1]);
  for (let x = 0; x < 16; x += 4) {
    fill(x, 0, x + 2, 15, C.roof[2]);
    for (let y = 0; y < 16; y++) set(x, y, C.roof[3]);
    for (let y = 0; y < 16; y++) set(x + 3, y, C.roof[0]);
  }
  for (let y = 3; y < 16; y += 5)
    for (let x = 0; x < 16; x++) set(x, y, C.roof[0]);
  for (let x = 0; x < 16; x++) set(x, 0, C.roof[3]);
});

// 6 白壁: 漆喰に木の横桟
tile(6, ({ set, fill }) => {
  fill(0, 0, 15, 15, C.plaster[2]);
  fill(0, 0, 15, 2, C.wood[1]);
  for (let x = 0; x < 16; x++) set(x, 2, C.wood[0]);
  fill(0, 13, 15, 15, C.wood[1]);
  for (let x = 0; x < 16; x++) set(x, 13, C.wood[2]);
  fill(0, 3, 0, 12, C.plaster[1]);
  set(6, 7, C.plaster[1]);
  set(11, 9, C.plaster[3]);
});

// 7 石段: 段の縁を明るく
tile(7, ({ set, fill }) => {
  fill(0, 0, 15, 15, C.stone[1]);
  [0, 8].forEach((y0) => {
    fill(0, y0, 15, y0 + 1, C.stone[3]);
    fill(0, y0 + 2, 15, y0 + 3, C.stone[2]);
    for (let x = 0; x < 16; x++) set(x, y0 + 7, C.stone[0]);
  });
});

// 8 木の柱（橋脚）
tile(8, ({ set, fill }) => {
  fill(5, 0, 10, 15, C.wood[1]);
  for (let y = 0; y < 16; y++) {
    set(5, y, C.wood[2]);
    set(6, y, C.wood[3]);
    set(10, y, C.wood[0]);
  }
  fill(4, 4, 11, 5, C.wood[0]);
});

// 9 草むら（地面の上に置く）
tile(9, ({ set, rnd }) => {
  for (let i = 0; i < 9; i++) {
    const x = 1 + Math.floor(rnd() * 14);
    const h = 3 + Math.floor(rnd() * 6);
    for (let y = 0; y < h; y++)
      set(
        x + (y > h / 2 && i % 2 ? 1 : 0),
        15 - y,
        C.grass[y === h - 1 ? 3 : 1 + (i % 2)],
      );
  }
});

// 10・11 石灯籠（上下 2 枚）
tile(10, ({ set, fill }) => {
  fill(2, 6, 13, 8, C.stone[2]);
  fill(4, 4, 11, 5, C.stone[2]);
  fill(7, 2, 8, 3, C.stone[3]);
  for (let x = 2; x <= 13; x++) set(x, 8, C.stone[0]);
  fill(4, 9, 11, 15, C.stone[1]);
  fill(6, 10, 9, 14, hex("#ffcf6a"));
  fill(7, 11, 8, 13, hex("#fff2b0"));
});
tile(11, ({ set, fill }) => {
  fill(3, 0, 12, 1, C.stone[2]);
  fill(6, 2, 9, 11, C.stone[1]);
  for (let y = 2; y <= 11; y++) set(6, y, C.stone[2]);
  fill(3, 12, 12, 15, C.stone[2]);
  for (let x = 3; x <= 12; x++) set(x, 12, C.stone[3]);
});

// 12 竹の柵
tile(12, ({ set, fill }) => {
  [1, 5, 9, 13].forEach((x) => {
    fill(x, 4, x + 1, 15, C.bamboo[1]);
    for (let y = 4; y < 16; y++) set(x, y, C.bamboo[2]);
    set(x, 4, C.bamboo[3]);
    set(x, 9, C.bamboo[0]);
    set(x + 1, 9, C.bamboo[0]);
  });
  fill(0, 7, 15, 7, C.wood[1]);
  fill(0, 12, 15, 12, C.wood[1]);
});

// 13 花
tile(13, ({ set }) => {
  [
    [3, 9],
    [9, 7],
    [12, 11],
  ].forEach(([x, y], i) => {
    for (let yy = y + 1; yy < 16; yy++) set(x, yy, C.grass[1]);
    [
      [0, -1],
      [-1, 0],
      [1, 0],
      [0, 1],
    ].forEach(([dx, dy]) => set(x + dx, y + dy, C.flower[i % 2]));
    set(x, y, C.white);
  });
});

// 14・15 のぼり旗（赤地に白い縁、竿）
tile(14, ({ fill }) => {
  fill(3, 0, 3, 15, C.wood[1]);
  fill(3, 0, 12, 0, C.wood[2]);
  fill(4, 1, 12, 15, C.red[1]);
  fill(4, 1, 12, 2, C.red[2]);
  fill(6, 5, 10, 12, C.white);
  fill(7, 6, 9, 11, C.red[2]);
});
tile(15, ({ set, fill }) => {
  fill(3, 0, 3, 15, C.wood[1]);
  fill(4, 0, 12, 5, C.red[1]);
  for (let x = 4; x <= 12; x += 2) set(x, 6, C.red[0]);
  fill(2, 14, 4, 15, C.stone[1]);
});

// 16 小石
tile(16, ({ set, fill }) => {
  fill(3, 13, 6, 15, C.stone[2]);
  set(3, 13, C.stone[3]);
  fill(9, 14, 11, 15, C.stone[1]);
  set(9, 14, C.stone[2]);
});

writePng(OUT, sheet);
console.log(`wrote ${OUT}`);
