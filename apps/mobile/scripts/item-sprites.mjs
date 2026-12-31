// 床に置く物（道具・お金・見つかった罠）のドット絵（assets/sprites/items.png）を作る。
// hero-sprites.mjs と同じく、部品を決まった形で置いて描く。
//   node apps/mobile/scripts/item-sprites.mjs
//
// 1 枚 32x32 で、ITEMS の順に左上から横へ 8 枚ずつ並べる。
// 薬・石板・杖は見た目（冒険ごとに種類へ割り当てられる）ごとに描き、正体は絵から分からないようにする。
// どれも黒い輪郭で囲み、右上に小さなきらめきを置いて、床の上で目に入りやすくする（罠は床の一部なので置かない）。
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  diamond,
  ellipse,
  paint,
  part,
  ramp,
  box,
  segment,
  union,
  writeSheet,
} from "./pixel-art.mjs";

const OUT = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../assets/sprites/items.png",
);
const COLS = 8;

const C = {
  glass: ramp("#6a7488", "#a8b4c8", "#dce4f0", "#ffffff"),
  cork: ramp("#4a2e1a", "#7a5030", "#a8784a", "#d8a878"),
  gray: ramp("#3a3a44", "#6a6a78", "#9a9aa8", "#d8d8e4"),
  green: ramp("#1a4a22", "#2e8a3a", "#5cc45a", "#c8ffb0"),
  red: ramp("#5a1218", "#a82430", "#e04a48", "#ffb0a0"),
  blue: ramp("#162e6a", "#2a56b8", "#4c8cf0", "#c0e0ff"),
  stone: ramp("#3a3640", "#646070", "#8e8a9c", "#c8c4d4"),
  whet: ramp("#4a5a66", "#7a8e9a", "#a8bcc6", "#e8f4f8"),
  rune: ramp("#3a8ab8", "#5ac0f0", "#a0e8ff", "#ffffff"),
  violet: ramp("#2e1446", "#5a2a86", "#8a4cc4", "#d0a8ff"),
  bread: ramp("#6a3a16", "#a8662a", "#d8963e", "#f8d088"),
  crumb: ramp("#a88a58", "#d8c08a", "#f0e0b0", "#fff8e0"),
  gem: ramp("#7a1020", "#c02040", "#ff5070", "#ffd0d8"),
  trap: ramp("#3a1a14", "#6a3020", "#a04a2a", "#e08050"),
  feather: ramp("#8a8a8a", "#d8d8d8", "#f0f0f0", "#ffffff"),
  bone: ramp("#6a6050", "#b8ac90", "#e4dcc4", "#fffaf0"),
  rust: ramp("#4a2210", "#8a4420", "#c06a34", "#e8a070"),
  sparkle: ramp("#fff6c0", "#fff6c0", "#fffbe0", "#ffffff"),
  wood: "wood",
  steel: "steel",
  blade: "blade",
  gold: "gold",
  leather: "leather",
  dark: "dark",
};

/** 右上の小さなきらめき（十字の光） */
const sparkle = (x = 24, y = 13) => [
  part(C.sparkle, union(box(x, y - 1, x, y + 1), box(x - 1, y, x + 1, y)), {
    flat: true,
  }),
];

/** 丸いフラスコ。liquid は中身の色 */
const flask = (liquid) => [
  part(C.glass, ellipse(16, 24.5, 6, 5.5), { round: true }),
  part(liquid, union(ellipse(16, 25.5, 5, 4.2), box(12, 25, 20, 28)), {
    round: true,
  }),
  part(C.glass, box(14, 15, 17, 19), { round: true, line: true }),
  part(C.cork, box(14, 13, 17, 15), { round: true, line: true }),
  part(C.glass, box(13, 22, 13, 23), { flat: true, light: 3 }),
  ...sparkle(),
];

/** 細長い小瓶 */
const vial = (liquid) => [
  part(C.glass, union(box(13, 15, 18, 29), box(12, 16, 19, 17)), {
    round: true,
  }),
  part(liquid, box(14, 20, 17, 28), { round: true }),
  part(C.cork, box(14, 12, 17, 14), { round: true, line: true }),
  part(C.glass, box(14, 17, 14, 19), { flat: true, light: 3 }),
  ...sparkle(22, 12),
];

/** 石板。round なら上が丸い墓石の形 */
const tablet = (rounded) => [
  part(
    C.stone,
    rounded
      ? union(ellipse(16, 18, 6, 5), box(10, 18, 22, 29))
      : union(box(10, 14, 22, 29)),
    { round: true },
  ),
  part(
    C.rune,
    rounded
      ? diamond(16, 21, 2.5)
      : union(box(13, 18, 19, 18), box(16, 18, 16, 25), box(13, 25, 19, 25)),
    {
      flat: true,
    },
  ),
  ...sparkle(25, 12),
];

/** 杖。crooked なら頭が曲がった木の杖、そうでなければ宝石の付いた紫の杖 */
const staff = (crooked) => [
  part(crooked ? C.wood : C.violet, segment(9, 29, 21, 15, 2), { line: true }),
  ...(crooked
    ? [
        part(
          C.wood,
          union(segment(21, 15, 23, 11, 2), segment(23, 11, 20, 9, 2)),
          { line: true },
        ),
      ]
    : [part(C.gem, ellipse(22, 13, 2.6, 2.6), { round: true, line: true })]),
  ...sparkle(26, 9),
];

const bread = (big) => [
  part(C.bread, big ? ellipse(16, 24, 9, 5.5) : ellipse(16, 25, 6.5, 4.2), {
    round: true,
  }),
  part(
    C.crumb,
    big
      ? union(
          segment(11, 22, 13, 20, 1.2),
          segment(15, 22, 17, 20, 1.2),
          segment(19, 22, 21, 20, 1.2),
        )
      : union(segment(13, 24, 15, 22, 1.2), segment(17, 24, 19, 22, 1.2)),
    {
      flat: true,
    },
  ),
  ...sparkle(big ? 26 : 24, 15),
];

const ITEMS = {
  "gray-flask": flask(C.gray),
  "green-flask": flask(C.green),
  "red-flask": flask(C.red),
  "blue-flask": flask(C.blue),
  "gray-vial": vial(C.gray),
  "green-vial": vial(C.green),
  "red-vial": vial(C.red),
  "blue-vial": vial(C.blue),
  tomb: tablet(true),
  tablet: tablet(false),
  "violet-staff": staff(false),
  "crooked-staff": staff(true),
  bread: bread(false),
  "big-bread": bread(true),
  arrow: [
    ...[0, 2, 4].map((o) =>
      part(C.wood, segment(8 + o, 28, 20 + o, 16, 1.3), { line: true }),
    ),
    ...[0, 2, 4].map((o) =>
      part(C.blade, diamond(21 + o, 15, 1.6), { line: true }),
    ),
    part(
      C.feather,
      union(segment(7, 26, 10, 29, 2), segment(11, 26, 14, 29, 2)),
      {
        line: true,
      },
    ),
    ...sparkle(26, 11),
  ],
  dagger: [
    part(C.blade, segment(15, 22, 22, 15, 2.2), { line: true }),
    part(C.gold, segment(11, 20, 15, 24, 1.6), { flat: true }),
    part(C.leather, segment(10, 27, 13, 24, 1.8), { line: true }),
    ...sparkle(25, 12),
  ],
  sword: [
    part(C.blade, segment(13, 25, 24, 10, 2.4), { line: true }),
    part(C.gold, segment(9, 22, 14, 27, 1.6), { flat: true }),
    part(C.leather, segment(8, 30, 11, 27, 1.8), { line: true }),
    ...sparkle(27, 9),
  ],
  axe: [
    part(C.wood, segment(9, 29, 20, 13, 1.8), { line: true }),
    part(C.steel, union(ellipse(21, 15, 4, 3.6), box(17, 13, 20, 17)), {
      round: true,
      line: true,
    }),
    ...sparkle(27, 10),
  ],
  "wood-shield": [
    part(C.wood, union(box(10, 14, 22, 22), ellipse(16, 22, 6, 7)), {
      round: true,
    }),
    part(C.leather, union(box(15, 14, 17, 28), box(10, 19, 22, 20)), {
      flat: true,
    }),
    ...sparkle(25, 12),
  ],
  "iron-shield": [
    part(C.steel, union(box(10, 14, 22, 22), ellipse(16, 22, 6, 7)), {
      round: true,
    }),
    part(C.gold, diamond(16, 21, 2.5), { round: true }),
    ...sparkle(25, 12),
  ],
  gold: [
    part(C.gold, ellipse(16, 27, 7, 3), { round: true }),
    part(C.gold, ellipse(14, 24.5, 4.5, 2.2), { round: true, line: true }),
    part(C.gold, ellipse(18.5, 23, 3.5, 1.8), { round: true, line: true }),
    part(C.gold, box(12, 26, 13, 26), { flat: true, light: 3 }),
    ...sparkle(24, 17),
  ],
  trap: [
    part(C.trap, ellipse(16, 26, 9, 4), { round: true }),
    part(C.dark, ellipse(16, 26, 6, 2.4), { flat: true }),
    part(
      C.red,
      union(box(12, 26, 12, 26), box(16, 25, 16, 25), box(20, 26, 20, 26)),
      {
        flat: true,
        light: 3,
      },
    ),
  ],
  // 砥石。灰色の細長い石に、研いだ跡の明るい筋を入れる
  whetstone: [
    part(C.stone, union(box(8, 21, 24, 27), ellipse(16, 21, 8, 1.5)), {
      round: true,
    }),
    part(C.whet, box(9, 20, 23, 22), { round: true, line: true }),
    part(C.whet, box(11, 21, 21, 21), { flat: true, light: 3 }),
    ...sparkle(26, 14),
  ],
  // 素材（獣の骨・鉄くず）。道中の床に落ちていて、踏むと拾う（持ち物の枠は使わない）
  bone: [
    part(C.bone, segment(10, 27, 22, 19, 1.6), { line: true }),
    part(
      C.bone,
      union(
        ellipse(9, 26, 1.8, 1.8),
        ellipse(11, 28.5, 1.8, 1.8),
        ellipse(21, 17.5, 1.8, 1.8),
        ellipse(23.5, 20, 1.8, 1.8),
      ),
      { round: true, line: true },
    ),
    ...sparkle(26, 13),
  ],
  scrap: [
    part(C.rust, union(box(9, 24, 15, 28), box(10, 23, 13, 23)), {
      round: true,
      line: true,
    }),
    part(C.steel, union(box(16, 22, 22, 27), box(18, 21, 21, 21)), {
      round: true,
      line: true,
    }),
    part(C.rust, box(13, 19, 17, 22), { round: true, line: true }),
    part(C.dark, union(box(18, 24, 18, 24), box(11, 26, 11, 26)), {
      flat: true,
    }),
    ...sparkle(25, 15),
  ],
};

const cells = Object.values(ITEMS).map((parts) => paint(parts));
const rows = [];
for (let i = 0; i < cells.length; i += COLS) {
  const row = cells.slice(i, i + COLS);
  while (row.length < COLS) row.push([]);
  rows.push({ cells: row });
}
writeSheet(OUT, rows, COLS);
