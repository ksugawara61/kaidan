// プレイヤー（騎士）のドット絵（assets/sprites/hero.png）を作る。手で 1 枚ずつ描く代わりに、
// 体の部品（兜・胴・脚・マント・剣・盾）を決まった形で置き、コマごとに部品をずらして描く。
//   node apps/mobile/scripts/hero-sprites.mjs
//
// 1 コマ 32x32 で、横に 8 コマ（待機 2・歩き 4・攻撃 2）、縦に向き 4 段（下・上・右・左）を並べる。
// 左は右を左右反転したもの。
// - 部品ごとに、左上の縁を明るく（たいまつ寄りの暖かい色）、右下の縁を暗くして立体に見せる
// - 手前の部品の縁には暗い線を引き、全体の外側を黒い輪郭で囲む
import { writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { crc32, deflateSync } from "node:zlib";

const CELL = 32;
const COLS = 8;
const ROWS = ["down", "up", "right", "left"];
const OUT = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../assets/sprites/hero.png",
);

const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
/** 影・地・明るい面・一番明るい所（たいまつの色を少し混ぜる）の 4 色 */
const ramp = (...colors) => colors.map(hex);

const OUTLINE = hex("#120c16");
const MATERIALS = {
  steel: ramp("#3a3f55", "#6a7490", "#a6b0c8", "#f1e2c6"),
  dark: ramp("#14141e", "#1f2130", "#2c2f44", "#3c4058"),
  cape: ramp("#4a1a2a", "#7c2a3c", "#a8404c", "#e07a60"),
  plume: ramp("#6a1c24", "#a8303a", "#d8504a", "#ffa070"),
  leather: ramp("#331f17", "#5a3824", "#86562f", "#b8844c"),
  gold: ramp("#5e3e12", "#a8781e", "#e0b444", "#fff2a8"),
  blade: ramp("#525c72", "#97a3bb", "#dbe3f0", "#ffffff"),
  shield: ramp("#1d2f5c", "#2c4a90", "#4670c0", "#9ac0f2"),
  wood: ramp("#3a2416", "#5c3a22", "#7e5432", "#a8784a"),
};

// ---- 形（mask） ------------------------------------------------------------

const rect = (x0, y0, x1, y1) => (x, y) =>
  x >= x0 && x <= x1 && y >= y0 && y <= y1;
const ellipse = (cx, cy, rx, ry) => (x, y) =>
  ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
const union =
  (...shapes) =>
  (x, y) =>
    shapes.some((s) => s(x, y));
const minus = (a, b) => (x, y) => a(x, y) && !b(x, y);
const shift = (shape, dx, dy) => (x, y) => shape(x - dx, y - dy);
/** 上ほど狭い台形（マント） */
const flare = (top, bottom, x0, x1, spread) => (x, y) =>
  y >= top &&
  y <= bottom &&
  x >= x0 - ((y - top) * spread) / (bottom - top) &&
  x <= x1 + ((y - top) * spread) / (bottom - top);
/** 太さ w の線分（剣の刃など） */
const segment = (ax, ay, bx, by, w) => (x, y) => {
  const [dx, dy] = [bx - ax, by - ay];
  const t = Math.max(
    0,
    Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)),
  );
  return Math.hypot(x - (ax + dx * t), y - (ay + dy * t)) <= w / 2;
};

/**
 * 部品。shape の中を material の色で塗る。round なら丸みのある物として横方向にも陰を付ける。
 * line なら、先に描いた部品と接する縁に暗い線を引く
 */
const part = (material, shape, options = {}) => ({
  material,
  shape,
  ...options,
});

// ---- 剣 --------------------------------------------------------------------

/** 握り（hx, hy）から角度 angle（度、右が 0・上が 90）へ伸びる剣。刃・鍔・柄・柄頭 */
const sword = (hx, hy, angle) => {
  const a = (angle * Math.PI) / 180;
  const [ux, uy] = [Math.cos(a), -Math.sin(a)];
  const [px, py] = [-uy, ux];
  const at = (d, s = 0) => [hx + ux * d + px * s, hy + uy * d + py * s];
  return [
    part("leather", segment(...at(-2.2), ...at(0.5), 1.6), { flat: true }),
    part("gold", segment(...at(-3), ...at(-3), 1.8), { flat: true }),
    part("blade", segment(...at(2), ...at(11.5), 2.1), {
      blade: { ux, uy, px, py, hx, hy },
      line: true,
    }),
    part("gold", segment(...at(1.2, -2.6), ...at(1.2, 2.6), 1.5), {
      flat: true,
      line: true,
    }),
  ];
};

// ---- 体 --------------------------------------------------------------------

/**
 * 1 コマの体の動き。body は胴から上の上下、legs は左右の足の上げ（正面・背面）か踏み出し（横）、
 * hand は剣を持つ手の位置と剣の角度、cape はマントの揺れ
 */
const POSES = {
  idle: [
    { body: 0, legs: [0, 0], cape: 0, hand: "rest" },
    { body: 1, legs: [0, 0], cape: 1, hand: "rest" },
  ],
  walk: [
    { body: 0, legs: [2, 0], cape: 1, hand: "rest", swing: 1 },
    { body: -1, legs: [0, 0], cape: 0, hand: "rest", swing: 0 },
    { body: 0, legs: [0, 2], cape: -1, hand: "rest", swing: -1 },
    { body: -1, legs: [0, 0], cape: 0, hand: "rest", swing: 0 },
  ],
  attack: [
    { body: 0, legs: [0, 0], cape: -1, hand: "raise" },
    { body: 1, legs: [0, 0], cape: 1, hand: "strike" },
  ],
};

/** 両脚と靴。lift は脚を上げる高さ、dx は横へずらす量 */
const legs = (x, lift, dx = 0) => [
  part("steel", rect(x + dx, 23, x + 2 + dx, 29 - lift)),
  part("leather", rect(x - 1 + dx, 28 - lift, x + 2 + dx, 30 - lift), {
    line: true,
  }),
];

/** 盾の紋（金の菱形） */
const emblem = (cx, cy) => (x, y) => Math.abs(x - cx) + Math.abs(y - cy) <= 2;

/** 正面（下向き）。剣は向かって左の手、盾は右の手 */
const front = (p) => {
  const b = p.body;
  const swing = p.swing ?? 0;
  const hands = {
    rest: [8, 21 + b + swing, 105],
    raise: [8, 12 + b, 125],
    strike: [10, 21 + b, -105],
  }[p.hand];
  const [hx, hy] = hands;
  const s = -swing;
  return [
    part("cape", flare(15 + b, 25, 10, 21, 1 + p.cape)),
    ...legs(12, p.legs[0]),
    ...legs(17, p.legs[1], 0).map((q, i) =>
      i === 1
        ? { ...q, shape: rect(17, 28 - p.legs[1], 20, 30 - p.legs[1]) }
        : q,
    ),
    part(
      "steel",
      shift(union(rect(11, 15, 20, 21), rect(12, 22, 19, 22)), 0, b),
      {
        round: true,
      },
    ),
    part("leather", shift(rect(11, 21, 20, 22), 0, b), { flat: true }),
    part("gold", shift(rect(15, 21, 16, 22), 0, b), { flat: true }),
    part("steel", shift(ellipse(15.5, 10.5, 5.9, 5.6), 0, b), {
      round: true,
      line: true,
    }),
    part(
      "dark",
      shift(minus(rect(11, 10, 20, 11), rect(15, 9, 16, 13)), 0, b),
      {
        flat: true,
      },
    ),
    part("steel", shift(rect(15, 9, 16, 13), 0, b), { flat: true, light: 2 }),
    part(
      "plume",
      shift(union(ellipse(15.5, 3.5, 1.8, 2.4), rect(15, 2, 16, 6)), 0, b),
      {
        round: true,
        line: true,
      },
    ),
    part("steel", shift(ellipse(10.5, 16.5, 2.6, 2.1), 0, b), { line: true }),
    part("steel", shift(ellipse(20.5, 16.5, 2.6, 2.1), 0, b), { line: true }),
    part("steel", segment(10, 17 + b, hx + 0.5, hy - 1, 2.6), { line: true }),
    part("leather", ellipse(hx + 0.5, hy, 1.6, 1.4), { line: true }),
    ...sword(...hands),
    part(
      "shield",
      shift(union(rect(19, 16, 25, 21), ellipse(22, 21.5, 3.5, 3.6)), 0, b + s),
      {
        round: true,
        line: true,
      },
    ),
    part("gold", shift(emblem(22, 20), 0, b + s), { round: true }),
  ];
};

/** 背面（上向き）。マントが背中を覆い、剣は向かって右、盾の裏は左 */
const back = (p) => {
  const b = p.body;
  const swing = p.swing ?? 0;
  const hands = {
    rest: [23, 21 + b - swing, 75],
    raise: [22, 12 + b, 60],
    strike: [17, 11 + b, 90],
  }[p.hand];
  const [hx, hy] = hands;
  const blade = sword(...hands);
  const behind = p.hand === "strike";
  return [
    ...(behind ? blade : []),
    ...legs(12, p.legs[0]),
    ...legs(17, p.legs[1]).map((q, i) =>
      i === 1
        ? { ...q, shape: rect(17, 28 - p.legs[1], 20, 30 - p.legs[1]) }
        : q,
    ),
    part("steel", shift(rect(11, 15, 20, 22), 0, b), { round: true }),
    part("steel", shift(ellipse(15.5, 10.5, 5.9, 5.6), 0, b), {
      round: true,
      line: true,
    }),
    part(
      "plume",
      shift(union(ellipse(15.5, 4, 1.8, 2.6), rect(15, 2, 16, 12)), 0, b),
      {
        round: true,
        line: true,
      },
    ),
    part("cape", flare(15 + b, 28, 11, 20, 3 + p.cape), { line: true }),
    part("steel", shift(ellipse(10.5, 16.5, 2.6, 2.1), 0, b), { line: true }),
    part("steel", shift(ellipse(20.5, 16.5, 2.6, 2.1), 0, b), { line: true }),
    part(
      "wood",
      shift(
        union(rect(6, 16, 12, 21), ellipse(9, 21.5, 3.5, 3.6)),
        0,
        b + swing,
      ),
      {
        round: true,
        line: true,
      },
    ),
    part("leather", shift(rect(6, 18, 12, 19), 0, b + swing), { flat: true }),
    part("steel", segment(21, 17 + b, hx - 0.5, hy - 1, 2.6), { line: true }),
    part("leather", ellipse(hx - 0.5, hy, 1.6, 1.4), { line: true }),
    ...(behind ? [] : blade),
  ];
};

/** 横（右向き）。手前に剣を持つ右手、奥に盾 */
const side = (p) => {
  const b = p.body;
  const swing = p.swing ?? 0;
  const stride = (p.legs[0] - p.legs[1]) * 1.5;
  const hands = {
    rest: [20 + swing, 20 + b, 55],
    raise: [12, 11 + b, 150],
    strike: [22, 17 + b, 0],
  }[p.hand];
  const [hx, hy] = hands;
  return [
    part(
      "shield",
      shift(union(rect(19, 15, 22, 22), ellipse(20.5, 22, 2, 3)), -swing, b),
      {
        round: true,
      },
    ),
    ...legs(14, 0, -stride),
    part("cape", flare(15 + b, 28, 9, 13, 3 + p.cape)),
    part("steel", shift(rect(12, 15, 19, 21), 0, b), { round: true }),
    part("leather", shift(rect(12, 21, 19, 22), 0, b), { flat: true }),
    ...legs(16, 0, stride).map((q, i) =>
      i === 1 ? { ...q, shape: rect(16 + stride, 28, 19 + stride, 30) } : q,
    ),
    part("steel", shift(ellipse(16, 10.5, 5.6, 5.6), 0, b), {
      round: true,
      line: true,
    }),
    part("dark", shift(rect(18, 10, 21, 11), 0, b), { flat: true }),
    part(
      "plume",
      shift(union(ellipse(14, 4, 3, 2.2), ellipse(10.5, 6.5, 2, 2.5)), 0, b),
      { round: true, line: true },
    ),
    part("steel", shift(ellipse(15, 16.5, 2.8, 2.2), 0, b), { line: true }),
    part("steel", segment(15, 17 + b, hx - 0.5, hy - 0.5, 2.6), { line: true }),
    part("leather", ellipse(hx, hy, 1.6, 1.4), { line: true }),
    ...sword(...hands),
  ];
};

const FIGURES = { down: front, up: back, right: side };

// ---- 塗り ------------------------------------------------------------------

/** 部品を順に塗る。返すのは 1 コマの色（RGBA）と、どの部品で塗ったか */
const paint = (parts) => {
  const px = Array.from({ length: CELL * CELL }, () => null);
  const owner = Array.from({ length: CELL * CELL }, () => -1);
  const at = (x, y) => y * CELL + x;
  parts.forEach((p, n) => {
    const inside = (x, y) =>
      x >= 0 && y >= 0 && x < CELL && y < CELL && p.shape(x + 0.5, y + 0.5);
    let [x0, x1] = [CELL, 0];
    for (let y = 0; y < CELL; y++)
      for (let x = 0; x < CELL; x++)
        if (inside(x, y)) [x0, x1] = [Math.min(x0, x), Math.max(x1, x)];
    const r = MATERIALS[p.material];
    for (let y = 0; y < CELL; y++)
      for (let x = 0; x < CELL; x++) {
        if (!inside(x, y)) continue;
        let tone = 1;
        if (p.blade) {
          const { px: sx, py: sy, hx, hy, ux, uy } = p.blade;
          const across = (x + 0.5 - hx) * sx + (y + 0.5 - hy) * sy;
          const along = (x + 0.5 - hx) * ux + (y + 0.5 - hy) * uy;
          tone = along > 10.5 ? 3 : across < 0 ? 2 : 1;
        } else if (!p.flat) {
          const lit = !inside(x - 1, y) || !inside(x, y - 1);
          const corner = !inside(x - 1, y - 1) && lit;
          const shaded = !inside(x + 1, y) || !inside(x, y + 1);
          const t = (x - x0) / Math.max(1, x1 - x0);
          if (p.round && t > 0.72) tone = 0;
          if (p.round && t < 0.3) tone = 2;
          if (shaded) tone = 0;
          if (lit) tone = corner ? 3 : 2;
        } else if (p.light !== undefined) tone = p.light;
        px[at(x, y)] = r[tone];
        owner[at(x, y)] = n;
      }
    // 手前の部品の、先に塗った部品と接する縁を暗くする
    if (!p.line) return;
    for (let y = 0; y < CELL; y++)
      for (let x = 0; x < CELL; x++) {
        if (owner[at(x, y)] !== n) continue;
        const touches = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ].some(([dx, dy]) => {
          const [nx, ny] = [x + dx, y + dy];
          if (nx < 0 || ny < 0 || nx >= CELL || ny >= CELL) return false;
          const o = owner[at(nx, ny)];
          return o >= 0 && o < n && parts[o].material !== p.material;
        });
        if (touches && !p.blade)
          px[at(x, y)] = r[0].map((v) => Math.round(v * 0.6));
      }
  });
  // 外側を黒い輪郭で囲む
  const out = px.slice();
  for (let y = 0; y < CELL; y++)
    for (let x = 0; x < CELL; x++) {
      if (px[at(x, y)]) continue;
      const near = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].some(([dx, dy]) => {
        const [nx, ny] = [x + dx, y + dy];
        return nx >= 0 && ny >= 0 && nx < CELL && ny < CELL && px[at(nx, ny)];
      });
      if (near) out[at(x, y)] = OUTLINE;
    }
  return out;
};

// ---- 並べて書き出す ----------------------------------------------------------

const FRAMES = [...POSES.idle, ...POSES.walk, ...POSES.attack];
const WIDTH = CELL * COLS;
const HEIGHT = CELL * ROWS.length;
const sheet = Buffer.alloc(WIDTH * HEIGHT * 4);
ROWS.forEach((dir, row) => {
  const mirror = dir === "left";
  FRAMES.forEach((pose, col) => {
    const cell = paint(FIGURES[mirror ? "right" : dir](pose));
    for (let y = 0; y < CELL; y++)
      for (let x = 0; x < CELL; x++) {
        const c = cell[y * CELL + (mirror ? CELL - 1 - x : x)];
        if (!c) continue;
        const i = ((row * CELL + y) * WIDTH + col * CELL + x) * 4;
        sheet.set([...c, 255], i);
      }
  });
});

const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type), data]);
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
};
const header = Buffer.alloc(13);
header.writeUInt32BE(WIDTH, 0);
header.writeUInt32BE(HEIGHT, 4);
header.set([8, 6, 0, 0, 0], 8);
const raw = Buffer.alloc((WIDTH * 4 + 1) * HEIGHT);
for (let y = 0; y < HEIGHT; y++)
  sheet.copy(raw, y * (WIDTH * 4 + 1) + 1, y * WIDTH * 4, (y + 1) * WIDTH * 4);
writeFileSync(
  OUT,
  Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]),
);
