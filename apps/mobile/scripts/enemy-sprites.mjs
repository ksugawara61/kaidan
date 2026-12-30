// 敵のドット絵（assets/sprites/enemies.png）を作る。hero-sprites.mjs と同じく、部品を決まった形で置き、
// コマごとに部品をずらして描く。
//   node apps/mobile/scripts/enemy-sprites.mjs
//
// 1 コマ 32x32 で、横に 8 コマ（待機 2・歩き 4・攻撃 2）、縦に敵の種類を ENEMIES の順に並べる。
// どの敵も右を向いた横向きで描き、盤面ではプレイヤーのいる側へ左右反転して向ける。
// 種類ごとにシルエット（四つ足・羽・不定形・人型の背丈と持ち物）を変え、遠目でも見分けられるようにする。
// 店主だけは武器を持たず、明るい前掛けと金貨の袋で、敵と見分けがつくようにする。
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  diamond,
  ellipse,
  flare,
  paint,
  part,
  ramp,
  box,
  scale,
  segment,
  shift,
  union,
  writeSheet,
} from "./pixel-art.mjs";

const OUT = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../assets/sprites/enemies.png",
);

export const C = {
  fur: ramp("#3a2e2e", "#6e5a52", "#9c8478", "#d8c0a8"),
  pink: ramp("#7a3a48", "#b8606e", "#e08c94", "#ffc8c0"),
  goblin: ramp("#2a4418", "#4a7428", "#76a83a", "#c4e070"),
  orc: ramp("#3a3a1c", "#66682e", "#8e9440", "#c8c878"),
  rag: ramp("#3a2a1c", "#5e4630", "#86684a", "#b89870"),
  bat: ramp("#241a2e", "#46335a", "#6a508a", "#a088c0"),
  jelly: ramp("#1c4a3e", "#2e8a6e", "#52c49a", "#c8fff0"),
  hood: ramp("#1c2028", "#343a48", "#4e5668", "#7c8498"),
  rust: ramp("#4a1e0e", "#8a3e16", "#c4642a", "#f0a060"),
  shadow: ramp("#1a1030", "#33215a", "#523a8a", "#8c70d0"),
  spider: ramp("#1e1426", "#3e2a4e", "#5e4474", "#9a7cb4"),
  ghost: ramp("#2a4652", "#4e8496", "#86c0cc", "#e8fcff"),
  skin: ramp("#6a3a24", "#a8663e", "#d0905e", "#f4c494"),
  fur2: ramp("#3a2a1a", "#6a4a2a", "#946a3e", "#c49a62"),
  red: ramp("#4a1010", "#8a1e1e", "#c03a2a", "#f07a50"),
  robe: ramp("#2a1640", "#4a2a6e", "#6e48a0", "#b090e0"),
  black: ramp("#0e0e14", "#22222e", "#3a3a4c", "#64647c"),
  apron: ramp("#8a7a5a", "#c8b88a", "#ece0b8", "#fff8e0"),
  green: ramp("#1e3a2a", "#2e6244", "#46885e", "#8cc8a0"),
  steel: "steel",
  wood: "wood",
  leather: "leather",
  gold: "gold",
  blade: "blade",
  dark: "dark",
  eye: ramp("#ffe070", "#ffe070", "#ffe070", "#ffffff"),
  glow: ramp("#ff4030", "#ff5040", "#ff7060", "#ffd0b0"),
  bone: ramp("#8a8070", "#c8bca0", "#ece0c4", "#ffffff"),
  orb: ramp("#3a68c8", "#6aa0ff", "#b0d4ff", "#ffffff"),
};

/** 1 コマの動き。b は体の上下、step は足の運び（-1〜1）、atk は 0 なし・1 振りかぶり・2 振り下ろし、t はコマの番号 */
export const POSES = [
  { b: 0, step: 0, atk: 0, t: 0 },
  { b: 1, step: 0, atk: 0, t: 1 },
  { b: 0, step: 1, atk: 0, t: 0 },
  { b: -1, step: 0, atk: 0, t: 1 },
  { b: 0, step: -1, atk: 0, t: 2 },
  { b: -1, step: 0, atk: 0, t: 3 },
  { b: 0, step: 0, atk: 1, t: 0 },
  { b: 1, step: 0, atk: 2, t: 1 },
];

const eye = (x, y) => part(C.eye, box(x, y, x, y), { flat: true });
const at = (hx, hy, angle, d, s = 0) => {
  const a = (angle * Math.PI) / 180;
  const [ux, uy] = [Math.cos(a), -Math.sin(a)];
  return [hx + ux * d - uy * s, hy + uy * d + ux * s];
};

// ---- 持ち物 -----------------------------------------------------------------

/** 握り（hx, hy）から角度 angle（度）へ向けた持ち物 */
export const WEAPONS = {
  none: () => [],
  dagger: (hx, hy, a) => [
    part(C.blade, segment(...at(hx, hy, a, 1), ...at(hx, hy, a, 6), 1.8), {
      line: true,
    }),
    part(
      C.gold,
      segment(...at(hx, hy, a, 1, -1.6), ...at(hx, hy, a, 1, 1.6), 1.2),
      {
        flat: true,
      },
    ),
  ],
  club: (hx, hy, a) => [
    part(C.wood, segment(...at(hx, hy, a, -1), ...at(hx, hy, a, 7), 2.2), {
      line: true,
    }),
    part(C.wood, ellipse(...at(hx, hy, a, 9), 2.6, 2.6), {
      round: true,
      line: true,
    }),
  ],
  staff: (hx, hy, a, orb = C.orb) => [
    part(C.wood, segment(...at(hx, hy, a, -6), ...at(hx, hy, a, 9), 1.6), {
      line: true,
    }),
    part(orb, ellipse(...at(hx, hy, a, 10.5), 2, 2), {
      round: true,
      line: true,
    }),
  ],
  axe: (hx, hy, a) => [
    part(C.wood, segment(...at(hx, hy, a, -1), ...at(hx, hy, a, 9), 1.6), {
      line: true,
    }),
    part(C.steel, ellipse(...at(hx, hy, a, 8, 2.2), 2.4, 2.4), { line: true }),
  ],
  greatsword: (hx, hy, a) => [
    part(C.black, segment(...at(hx, hy, a, -2.5), ...at(hx, hy, a, 0.5), 1.8), {
      flat: true,
    }),
    part(C.dark, segment(...at(hx, hy, a, 1.5), ...at(hx, hy, a, 15), 2.8), {
      line: true,
    }),
    part(C.glow, segment(...at(hx, hy, a, 3), ...at(hx, hy, a, 13), 0.8), {
      flat: true,
    }),
    part(
      C.black,
      segment(...at(hx, hy, a, 1, -3), ...at(hx, hy, a, 1, 3), 1.6),
      {
        flat: true,
      },
    ),
  ],
  pouch: (hx, hy) => [
    part(C.leather, ellipse(hx + 1, hy + 2.5, 2.6, 2.6), {
      round: true,
      line: true,
    }),
    part(C.gold, diamond(hx + 1, hy + 2.5, 1), { flat: true, light: 3 }),
  ],
};

// ---- 人型 -------------------------------------------------------------------

/**
 * 右を向いた人型。s は背丈の倍率、head は頭の飾り、weapon は持ち物、robe なら足元まで覆う衣
 */
export const humanoid =
  ({
    s = 1,
    skin,
    body,
    legs,
    head,
    weapon,
    robe,
    weaponArgs = [],
    broad = 0,
  }) =>
  (p) => {
    const b = p.b;
    const stride = p.step * 1.5;
    const hand = [
      [19, 21 + b, 60],
      [12, 11 + b, 150],
      [23, 17 + b, -10],
    ][p.atk];
    const [hx, hy, angle] = hand;
    const back = p.atk === 1;
    const parts = [
      ...(back ? WEAPONS[weapon](hx, hy, angle, ...weaponArgs) : []),
      ...(robe
        ? [part(body, shift(flare(16, 29, 12, 18, 3), 0, b), { round: true })]
        : [
            part(legs, box(14 - stride, 23, 16 - stride, 29)),
            part(C.leather, box(14 - stride, 28, 17 - stride, 30)),
          ]),
      part(body, shift(box(12 - broad, 15, 19 + broad, 22), 0, b), {
        round: true,
      }),
      ...(robe
        ? []
        : [
            part(legs, box(16 + stride, 23, 18 + stride, 29), { line: true }),
            part(C.leather, box(16 + stride, 28, 19 + stride, 30), {
              line: true,
            }),
          ]),
      ...head(b),
      part(body, shift(ellipse(15, 16.5, 2.8 + broad / 2, 2.2), 0, b), {
        line: true,
      }),
      part(skin, segment(15, 17 + b, hx - 0.5, hy - 0.5, 2.4 + broad / 2), {
        line: true,
      }),
      part(skin, ellipse(hx, hy, 1.5, 1.4), { line: true }),
      ...(back ? [] : WEAPONS[weapon](hx, hy, angle, ...weaponArgs)),
    ];
    return parts.map((q) => ({ ...q, shape: scale(q.shape, s) }));
  };

/** 頭（右向き）。cx, cy は中心、r は半径 */
const skull =
  (m, cx = 16, cy = 10.5, r = 5) =>
  (b) =>
    part(m, shift(ellipse(cx, cy, r, r * 0.95), 0, b), {
      round: true,
      line: true,
    });

const HEADS = {
  goblin: (b) => [
    part(
      C.goblin,
      shift(union(segment(11, 8, 6, 5, 2.2), segment(11, 9, 7, 9, 1.6)), 0, b),
      {
        line: true,
      },
    ),
    skull(C.goblin, 16, 11, 4.6)(b),
    part(C.goblin, shift(ellipse(20.5, 12.5, 1.6, 1.2), 0, b), { round: true }),
    part(C.glow, shift(box(18, 10, 19, 10), 0, b), { flat: true }),
  ],
  orc: (b) => [
    skull(C.orc, 17, 10.5, 5.2)(b),
    part(C.dark, shift(box(13, 6, 20, 7), 0, b), { flat: true }),
    part(
      C.bone,
      shift(union(box(21, 12, 21, 13), box(19, 12, 19, 13)), 0, b - 1),
      {
        flat: true,
        light: 2,
      },
    ),
    eye(19, 9 + b),
  ],
  hood: (b) => [
    part(
      C.hood,
      shift(union(ellipse(15, 10.5, 5.4, 5.4), segment(12, 8, 8, 13, 3)), 0, b),
      {
        round: true,
        line: true,
      },
    ),
    part(C.dark, shift(ellipse(18.5, 11.5, 2.6, 2.4), 0, b), { flat: true }),
    eye(19, 11 + b),
  ],
  hat: (color) => (b) => [
    skull(C.dark, 16, 11.5, 4.4)(b),
    eye(18, 11 + b),
    eye(20, 11 + b),
    part(
      color,
      shift(
        union(
          box(9, 8, 23, 8),
          flare(1, 7, 15, 16, 4),
          segment(15, 1, 11, -1, 2),
        ),
        0,
        b,
      ),
      {
        round: true,
        line: true,
      },
    ),
  ],
  brute: (b) => [
    skull(C.skin, 16.5, 10.5, 5)(b),
    part(C.fur2, shift(ellipse(19, 14.5, 3.2, 2.6), 0, b), { round: true }),
    part(C.dark, shift(box(18, 9, 21, 9), 0, b), { flat: true }),
    eye(19, 10 + b),
  ],
  wild: (b) => [
    part(
      C.red,
      shift(
        union(
          ellipse(13, 8, 4, 4),
          segment(12, 6, 7, 9, 2),
          segment(12, 9, 8, 13, 2),
        ),
        0,
        b,
      ),
      {
        round: true,
      },
    ),
    skull(C.skin, 16.5, 10.5, 4.8)(b),
    part(C.red, shift(box(15, 6, 21, 7), 0, b), { flat: true }),
    part(C.glow, shift(box(19, 10, 20, 10), 0, b), { flat: true }),
  ],
  horned: (b) => [
    part(
      C.bone,
      shift(union(segment(13, 7, 9, 2, 2), segment(19, 7, 22, 2, 2)), 0, b),
      {
        line: true,
      },
    ),
    skull(C.black, 16, 10.5, 5.4)(b),
    part(C.glow, shift(box(18, 10, 21, 10), 0, b), { flat: true }),
  ],
  merchant: (b) => [
    skull(C.skin, 16, 11, 4.8)(b),
    part(
      C.fur2,
      shift(
        union(ellipse(19.5, 13.5, 2.4, 1.2), ellipse(17.5, 13.5, 1.6, 1)),
        0,
        b,
      ),
      {
        round: true,
      },
    ),
    part(C.dark, shift(box(19, 10, 19, 10), 0, b), { flat: true }),
    part(
      C.green,
      shift(union(ellipse(15.5, 7.5, 5.2, 2.8), box(16, 8, 22, 9)), 0, b),
      {
        round: true,
        line: true,
      },
    ),
  ],
};

// ---- 人型でない敵 --------------------------------------------------------------

/** ネズミ。低く長い四つ足と、後ろへ伸びる尾 */
const rat = (p) => {
  const lunge = p.atk === 2 ? 3 : p.atk === 1 ? -1 : 0;
  const s = p.step;
  return [
    part(
      C.pink,
      union(segment(7, 25, 2, 21, 1.4), segment(2, 21, 1, 16, 1.2)),
      { flat: true },
    ),
    part(C.pink, box(9 - s, 27, 10 - s, 30)),
    part(C.pink, box(19 + s, 27, 20 + s, 30)),
    part(C.fur, ellipse(14 + lunge / 2, 24 + p.b * 0.5, 8, 5), { round: true }),
    part(C.pink, box(12 + s, 27, 13 + s, 30), { line: true }),
    part(C.pink, box(22 - s + lunge, 27, 23 - s + lunge, 30), { line: true }),
    part(C.fur, ellipse(22 + lunge, 23 + p.b * 0.5, 4.5, 3.6), {
      round: true,
      line: true,
    }),
    part(C.pink, ellipse(26.5 + lunge, 24 + p.b * 0.5, 1.4, 1.2), {
      flat: true,
    }),
    part(C.pink, ellipse(20 + lunge, 18.5 + p.b * 0.5, 2, 2.2), {
      round: true,
      line: true,
    }),
    part(C.glow, box(23 + lunge, 22, 23 + lunge, 22), { flat: true }),
    ...(p.atk === 2
      ? [part(C.bone, box(25 + lunge, 26, 26 + lunge, 26), { flat: true })]
      : []),
  ];
};

/** コウモリ。宙に浮き、いつも羽ばたく */
const bat = (p) => {
  const up = [1, -1, 1, 0, -1, 0, -1, 1][POSES.indexOf(p)] ?? 0;
  const dx = p.atk === 2 ? 4 : p.atk === 1 ? -2 : 0;
  const y = 14 + p.b + (p.atk === 2 ? 4 : 0);
  const wing = (dir) =>
    union(
      segment(16 + dx, y, 16 + dx + dir * 7, y - 4 * up - 2, 3),
      segment(
        16 + dx + dir * 7,
        y - 4 * up - 2,
        16 + dx + dir * 13,
        y - 2 * up + 2,
        2,
      ),
      segment(16 + dx + dir * 4, y + 1, 16 + dx + dir * 11, y - 2 * up + 3, 2),
    );
  return [
    part(C.bat, wing(-1), { round: true }),
    part(
      C.bat,
      union(
        ellipse(16 + dx, y, 4, 4.5),
        segment(14 + dx, y - 4, 13 + dx, y - 8, 1.6),
        segment(18 + dx, y - 4, 19 + dx, y - 8, 1.6),
      ),
      {
        round: true,
        line: true,
      },
    ),
    part(C.bat, wing(1), { round: true, line: true }),
    part(C.glow, box(18 + dx, y - 1, 18 + dx, y - 1), { flat: true }),
    part(C.bone, box(18 + dx, y + 2, 18 + dx, y + 3), {
      flat: true,
      light: 2,
    }),
  ];
};

/** ゼリー。ぷるぷると伸び縮みする不定形 */
const jelly = (p) => {
  const squash = [0, 1, 1, 0, -1, 0, -2, 2][POSES.indexOf(p)] ?? 0;
  const lean = p.atk === 2 ? 4 : p.atk === 1 ? -1 : p.step;
  const [rx, ry] = [8.5 + squash, 7 - squash];
  return [
    part(
      C.jelly,
      union(
        ellipse(16 + lean / 2, 30 - ry, rx, ry),
        box(16 + lean / 2 - rx + 1, 27, 16 + lean / 2 + rx - 1, 30),
      ),
      {
        round: true,
      },
    ),
    part(C.jelly, ellipse(12 + lean / 2, 30 - ry * 1.3, 2, 1.6), {
      flat: true,
      light: 3,
    }),
    part(
      C.dark,
      union(
        box(17 + lean, 30 - ry, 17 + lean, 31 - ry),
        box(21 + lean, 30 - ry, 21 + lean, 31 - ry),
      ),
      {
        flat: true,
      },
    ),
  ];
};

/** サビムシ。錆色の甲羅と触角、6 本の脚 */
const rustbug = (p) => {
  const lunge = p.atk === 2 ? 3 : p.atk === 1 ? -1 : 0;
  const s = p.step;
  const legsAt = (o) =>
    [8, 13, 18].map((x, i) =>
      part(
        C.dark,
        segment(
          x + (i % 2 ? s : -s) + o,
          26,
          x + 1 + (i % 2 ? -s : s) + o,
          30,
          1.4,
        ),
        { flat: true },
      ),
    );
  return [
    ...legsAt(1),
    part(
      C.dark,
      union(
        segment(25 + lunge, 22, 29 + lunge, 16 + p.b, 1),
        segment(24 + lunge, 22, 27 + lunge, 15 + p.b, 1),
      ),
      {
        flat: true,
      },
    ),
    part(C.dark, ellipse(24 + lunge, 25, 3.6, 3), { round: true, line: true }),
    part(C.rust, ellipse(15, 24 + p.b * 0.5, 9.5, 6), {
      round: true,
      line: true,
    }),
    part(C.dark, box(15, 19 + p.b, 15, 29), { flat: true }),
    part(C.rust, ellipse(11, 21 + p.b * 0.5, 2, 1.4), { flat: true, light: 3 }),
    ...legsAt(0),
    part(C.glow, box(25 + lunge, 24, 25 + lunge, 24), { flat: true }),
    ...(p.atk === 2
      ? [
          part(
            C.bone,
            union(
              segment(27 + lunge, 25, 30 + lunge, 23, 1),
              segment(27 + lunge, 27, 30 + lunge, 28, 1),
            ),
            { flat: true },
          ),
        ]
      : []),
  ];
};

/** 眠り蜘蛛。大きな腹と 8 本の脚、赤い目がいくつも並ぶ */
const spider = (p) => {
  const s = p.step;
  const raise = p.atk === 2 ? 2 : p.atk === 1 ? 7 : 0;
  const KNEES = [6, 12, 21, 27];
  const leg = (i, o) => {
    const k = KNEES[i] + o + (i % 2 ? s : -s);
    const lift = i === 3 ? raise : 0;
    const foot = k + (i < 2 ? -2 : 2);
    return union(
      segment(17 + o, 23 + p.b, k, 15 - lift, 1.5),
      segment(k, 15 - lift, foot, 30 - lift * 1.5, 1.4),
    );
  };
  const legs = (o, front) =>
    [0, 1, 2, 3].map((i) =>
      part(front ? C.spider : C.black, leg(i, o), { flat: true }),
    );
  return [
    ...legs(-1, false),
    part(C.spider, ellipse(11, 22 + p.b, 6.5, 5.5), {
      round: true,
      line: true,
    }),
    part(C.glow, diamond(10, 21 + p.b, 1.5), { flat: true, light: 0 }),
    part(C.spider, ellipse(19.5, 23 + p.b * 0.5, 4.2, 3.6), {
      round: true,
      line: true,
    }),
    part(
      C.glow,
      union(box(21, 21, 21, 21), box(22, 22, 22, 22), box(23, 21, 23, 21)),
      { flat: true },
    ),
  ];
};

/** 吸い取り霊。宙に浮くぼろ布の霊。爪の手を伸ばす */
const wraith = (p) => {
  const sway = [0, 1, 1, 0, -1, 0, -1, 1][POSES.indexOf(p)] ?? 0;
  const reach = p.atk === 2 ? 6 : p.atk === 1 ? -2 : 0;
  const y = p.b - 2;
  const hem = (x, yy) => !((Math.floor(x) + sway) % 3 === 0 && yy > 26 + y);
  const cloak = (x, yy) =>
    flare(8 + y, 28 + y, 13, 18, 6)(x + sway * 0.5, yy) && hem(x, yy);
  return [
    part(C.ghost, cloak, { round: true }),
    part(C.ghost, shift(ellipse(16, 9, 5.2, 5.4), 0, y), {
      round: true,
      line: true,
    }),
    part(C.black, shift(ellipse(18, 10, 3, 3.2), 0, y), { flat: true }),
    part(C.eye, shift(union(box(18, 10, 18, 10), box(20, 10, 20, 10)), 0, y), {
      flat: true,
    }),
    part(C.ghost, segment(16, 16 + y, 21 + reach, 20 + y, 2.2), { line: true }),
    part(
      C.bone,
      union(
        segment(21 + reach, 20 + y, 24 + reach, 18 + y, 1),
        segment(21 + reach, 20 + y, 24 + reach, 21 + y, 1),
      ),
      {
        flat: true,
        light: 2,
      },
    ),
  ];
};

/** 種類の順。アプリの scene/transform.ts の ENEMY_ROWS と同じ順に並べる */
export const ENEMIES = {
  rat,
  goblin: humanoid({
    s: 0.85,
    skin: C.goblin,
    body: C.rag,
    legs: C.goblin,
    head: HEADS.goblin,
    weapon: "dagger",
  }),
  orc: humanoid({
    s: 1.1,
    skin: C.orc,
    body: C.leather,
    legs: C.orc,
    head: HEADS.orc,
    weapon: "club",
    broad: 1,
  }),
  bat,
  jelly,
  thief: humanoid({
    s: 0.95,
    skin: C.skin,
    body: C.hood,
    legs: C.hood,
    head: HEADS.hood,
    weapon: "dagger",
  }),
  rustbug,
  mage: humanoid({
    s: 0.95,
    skin: C.shadow,
    body: C.shadow,
    head: HEADS.hat(C.shadow),
    weapon: "staff",
    robe: true,
    weaponArgs: [C.glow],
  }),
  sleeper: spider,
  wraith,
  brute: humanoid({
    s: 1.15,
    skin: C.skin,
    body: C.fur2,
    legs: C.skin,
    head: HEADS.brute,
    weapon: "club",
    broad: 2,
  }),
  berserker: humanoid({
    s: 1.05,
    skin: C.skin,
    body: C.red,
    legs: C.leather,
    head: HEADS.wild,
    weapon: "axe",
    broad: 1,
  }),
  sorcerer: humanoid({
    s: 1.05,
    skin: C.bone,
    body: C.robe,
    head: HEADS.hat(C.robe),
    weapon: "staff",
    robe: true,
  }),
  knight: humanoid({
    s: 1.12,
    skin: C.black,
    body: C.black,
    legs: C.black,
    head: HEADS.horned,
    weapon: "greatsword",
    broad: 1,
  }),
  shopkeeper: humanoid({
    s: 1.0,
    skin: C.skin,
    body: C.apron,
    legs: C.green,
    head: HEADS.merchant,
    weapon: "pouch",
    broad: 2,
  }),
};

if (process.argv[1] === fileURLToPath(import.meta.url))
  writeSheet(
    OUT,
    Object.values(ENEMIES).map((figure) => ({
      cells: POSES.map((pose) => paint(figure(pose))),
    })),
    POSES.length,
  );
