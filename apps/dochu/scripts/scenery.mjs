// 背景（遠くの山・手前の町並み）とゴールの鳥居を作る。
//   node apps/dochu/scripts/scenery.mjs
//
// 背景は 512x224 で、左右の端がつながる（横に並べて流す）。空の色はアプリが Skia のグラデーションで塗る。
// - bg-far.png: 夕暮れの山並みと、雪をかぶった高い山。ゆっくり流れる
// - bg-near.png: 瓦屋根の家と松の影。山より速く流れる
// - torii.png: ゴールの鳥居（48x64）
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { canvas, hex, random, writePng } from "./canvas.mjs";

const DIR = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../assets/sprites",
);
const [W, H] = [512, 224];
const TAU = Math.PI * 2;

/** 周期 W の滑らかな起伏（左右の端で同じ高さになる） */
const ridge = (seed, terms) => {
  const rnd = random(seed);
  const waves = terms.map(([k, amp]) => ({ k, amp, phase: rnd() * TAU }));
  return (x) =>
    waves.reduce(
      (h, w) => h + w.amp * Math.sin((x / W) * TAU * w.k + w.phase),
      0,
    );
};

// ---- 遠景 -------------------------------------------------------------------
const far = canvas(W, H);
const back = ridge(3, [
  [2, 14],
  [5, 7],
  [11, 3],
]);
const front = ridge(8, [
  [3, 12],
  [7, 6],
  [17, 2],
]);
const peak = (x) => {
  // 雪の山（x=150 あたり）。周期の中に 1 つ
  const d = Math.abs(((x - 150 + W / 2) % W) - W / 2);
  return Math.max(0, 70 - d * 0.62) + Math.max(0, 12 - d * 0.05);
};
for (let x = 0; x < W; x++) {
  const top0 = Math.round(120 - back(x) - peak(x));
  for (let y = top0; y < H; y++) {
    const snow =
      y < top0 + 10 && peak(x) > 40 && y - top0 < (peak(x) - 40) * 0.35 + 2;
    far.set(
      x,
      y,
      snow ? hex("#e8dcf0") : hex(y < top0 + 2 ? "#8a6aa0" : "#6a5288"),
    );
  }
  const top1 = Math.round(150 - front(x));
  for (let y = top1; y < H; y++)
    far.set(x, y, hex(y < top1 + 2 ? "#5a4470" : "#463660"));
}
// 雲（横長の楕円を重ねる）
const rnd = random(21);
for (let i = 0; i < 7; i++) {
  const [cx, cy, rx] = [rnd() * W, 30 + rnd() * 50, 18 + rnd() * 26];
  for (let dx = -rx; dx <= rx; dx++)
    for (let dy = -5; dy <= 3; dy++) {
      if ((dx / rx) ** 2 + (dy / 5) ** 2 > 1) continue;
      const x = Math.round((cx + dx + W) % W);
      far.set(x, Math.round(cy + dy), hex(dy < -2 ? "#ffe0c8" : "#f0b8a8"));
    }
}
writePng(`${DIR}/bg-far.png`, far);

// ---- 近景 -------------------------------------------------------------------
const near = canvas(W, H);
const shade = hex("#2a1f3a");
const rim = hex("#4a3458");
const ground = 196;
near.fill(0, ground, W - 1, H - 1, shade);
/** 瓦屋根の家。屋根は上ほど狭く、軒が反る */
const house = (x0, w, h) => {
  const base = ground;
  const roofTop = base - h;
  for (let x = x0; x < x0 + w; x++)
    for (let y = roofTop + 10; y < base; y++) near.set(x % W, y, shade);
  for (let i = 0; i < 12; i++) {
    const inset = Math.max(0, 10 - i) * 1.4 - (i > 9 ? 2 : 0);
    for (let x = Math.round(x0 - 4 + inset); x < x0 + w + 4 - inset; x++)
      near.set((x + W) % W, roofTop + i, i === 0 ? rim : shade);
  }
  // 窓の明かり
  for (let x = x0 + 4; x < x0 + w - 6; x += 9)
    near.fill(x % W, roofTop + 16, (x % W) + 3, roofTop + 20, hex("#f0a050"));
};
/** 松。幹と、横に張り出す段々の葉 */
const pine = (x0, h) => {
  for (let y = ground - h; y < ground; y++) {
    near.set(x0, y, shade);
    near.set(x0 + 1, y, shade);
  }
  [0.15, 0.4, 0.65].forEach((t, i) => {
    const y = Math.round(ground - h + h * t);
    const half = 9 + i * 3;
    for (let dx = -half; dx <= half; dx++)
      for (let dy = -3; dy <= 2; dy++)
        if ((dx / half) ** 2 + (dy / 3.5) ** 2 <= 1)
          near.set((x0 + dx + W) % W, y + dy, dy === -3 ? rim : shade);
  });
};
[
  [10, 40, 34],
  [70, 30, 28],
  [200, 46, 38],
  [262, 28, 26],
  [380, 38, 32],
  [440, 34, 30],
].forEach(([x, w, h]) => house(x, w, h));
[
  [120, 60],
  [170, 44],
  [320, 66],
  [350, 40],
  [490, 52],
].forEach(([x, h]) => pine(x, h));
writePng(`${DIR}/bg-near.png`, near);

// ---- 鳥居 -------------------------------------------------------------------
const torii = canvas(48, 64);
const red = [hex("#7a1a14"), hex("#c8321e"), hex("#ec5a32")];
const black = hex("#201418");
// 笠木（いちばん上の反った横木）
for (let x = 1; x <= 46; x++) {
  const lift = Math.round(((x - 23.5) / 23) ** 4 * 3);
  torii.fill(x, 6 - lift, x, 9 - lift, black);
}
torii.fill(4, 10, 43, 13, red[1]);
torii.fill(4, 10, 43, 10, red[2]);
// 貫（2 本目の横木）と額
torii.fill(6, 20, 41, 22, red[1]);
torii.fill(6, 20, 41, 20, red[2]);
torii.fill(20, 13, 27, 20, black);
torii.fill(21, 14, 26, 19, hex("#d8b048"));
// 柱
[
  [11, 15],
  [32, 36],
].forEach(([x0, x1]) => {
  torii.fill(x0, 13, x1, 59, red[1]);
  torii.fill(x0, 13, x0, 59, red[2]);
  torii.fill(x1, 13, x1, 59, red[0]);
  torii.fill(x0 - 1, 58, x1 + 1, 63, black);
});
torii.outline(hex("#120c16"));
writePng(`${DIR}/torii.png`, torii);
console.log("wrote bg-far.png bg-near.png torii.png");
