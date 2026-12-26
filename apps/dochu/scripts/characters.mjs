// 主人公・化け狸・手裏剣と小判のドット絵（assets/sprites/{hero,tanuki,items}.png）を作る。
//   node apps/dochu/scripts/characters.mjs
//
// 1 コマ 32x32。kaidan の apps/mobile/scripts/pixel-art.mjs の部品（形と色）を奥から順に塗る仕組みを使う。
// どれも右向きに描き、2 段目に左右反転した左向きを置く（Skia の Atlas は反転できないため）。
// - hero.png: 待機 2・走り 4・跳ぶ・落ちる・斬る 3・投げる・のけぞり（13 コマ）
// - tanuki.png: 歩き 2・のけぞり・倒れ（4 コマ）
// - items.png: 手裏剣 2・小判 3（5 コマ、左向きの段なし）
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  ellipse,
  flare,
  paint,
  part,
  ramp,
  rect,
  segment,
  union,
  writeSheet,
} from "../../mobile/scripts/pixel-art.mjs";

const DIR = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../assets/sprites",
);

const M = {
  straw: ramp("#5a4320", "#8a6a32", "#c09a50", "#ecd492"),
  skin: ramp("#6b3b2a", "#b06d4f", "#e0a07a", "#f6d0a8"),
  kimono: ramp("#1a2040", "#2c3a70", "#4a5ea8", "#8aa0e0"),
  hakama: ramp("#24202a", "#3c3644", "#5a5266", "#847a90"),
  scarf: ramp("#4a1418", "#9c2028", "#d83a3a", "#ff8a5a"),
  sheath: ramp("#140c10", "#2a1a20", "#4a2e36", "#6e4652"),
  blade: ramp("#525c72", "#97a3bb", "#dbe3f0", "#ffffff"),
  fur: ramp("#3a2214", "#6e4422", "#a06a34", "#cc9450"),
  belly: ramp("#8a7050", "#d8c09a", "#f0dcb8", "#fff4dc"),
  mask: ramp("#140c10", "#2a1c18", "#3a2a22", "#4a382c"),
  leaf: ramp("#1e4a1a", "#3a7a2a", "#64b040", "#a8e070"),
  gold: ramp("#5e3e12", "#a8781e", "#e0b444", "#fff2a8"),
  steel: ramp("#2a2e3a", "#5a6274", "#9aa4b8", "#e8eef8"),
  eye: ramp("#0c0810", "#0c0810", "#0c0810", "#0c0810"),
};

// ---- 主人公 -----------------------------------------------------------------

/** 握り（hx, hy）から角度（度、右が 0・上が 90）へ伸びる刀 */
const katana = (hx, hy, angle) => {
  const a = (angle * Math.PI) / 180;
  const [ux, uy] = [Math.cos(a), -Math.sin(a)];
  const at = (d) => [hx + ux * d, hy + uy * d];
  return [
    part(M.sheath, segment(...at(-3), ...at(0.5), 1.8), { flat: true }),
    part(M.gold, segment(...at(1), ...at(1), 2.4), { flat: true }),
    part(M.blade, segment(...at(2), ...at(13), 1.8), {
      light: 2,
      flat: true,
      line: true,
    }),
  ];
};

/**
 * 1 コマの姿勢。bob は体の上下、back・front は足先の位置（腰からのずれ）、
 * hand は前の手の位置、sword は刀の角度（なければ鞘の中）、lean は上体の傾き
 */
const POSES = [
  { bob: 0, back: [-3, 0], front: [2, 0], hand: [19, 21] },
  { bob: 1, back: [-3, 0], front: [2, 0], hand: [19, 22] },
  { bob: 0, back: [-5, -1], front: [4, 0], hand: [15, 21], lean: 1 },
  { bob: 1, back: [-2, 0], front: [1, -2], hand: [18, 21], lean: 1 },
  { bob: 0, back: [4, 0], front: [-5, -1], hand: [21, 20], lean: 1 },
  { bob: 1, back: [1, -2], front: [-2, 0], hand: [18, 21], lean: 1 },
  { bob: -1, back: [-3, -4], front: [3, -3], hand: [21, 15] },
  { bob: 0, back: [-4, 0], front: [3, -1], hand: [22, 18] },
  {
    bob: 0,
    back: [-4, 0],
    front: [4, 0],
    hand: [14, 15],
    sword: 135,
    lean: -1,
  },
  { bob: 1, back: [-5, 0], front: [5, 0], hand: [23, 19], sword: 5, lean: 2 },
  { bob: 1, back: [-5, 0], front: [5, 0], hand: [22, 22], sword: -40, lean: 2 },
  { bob: 0, back: [-4, 0], front: [4, 0], hand: [25, 16], lean: 2 },
  { bob: 0, back: [-2, -1], front: [5, -2], hand: [12, 13], lean: -2 },
];

const hero = ({ bob, back, front, hand, sword, lean = 0 }) => {
  const hipY = 24 + bob;
  const leg = ([dx, lift]) =>
    union(
      segment(16, hipY, 16 + dx, 30 + lift, 3.2),
      rect(16 + dx - 1, 29 + lift, 16 + dx + 2.5, 31 + lift),
    );
  const top = 0 + bob;
  const x = (v) => v + lean;
  const shoulder = [x(17), 17 + top];
  return [
    // 後ろになびく襟巻
    part(
      M.scarf,
      segment(x(13), 15 + top, x(6), 16 + top + (bob ? 1 : -1), 2.4),
    ),
    part(M.hakama, leg(back), { line: true }),
    part(M.sheath, segment(13, 22 + bob, 7, 25 + bob, 2), { flat: true }),
    part(M.kimono, flare(15 + top, 25 + bob, x(13), x(19), 1.5), {
      round: true,
    }),
    part(M.scarf, rect(x(12), 21 + bob, x(21), 23 + bob), {
      flat: true,
      light: 2,
    }),
    part(M.hakama, leg(front), { line: true }),
    part(M.skin, ellipse(x(17.5), 12.5 + top, 3.6, 3.4), { line: true }),
    part(M.eye, rect(x(19.5), 12 + top, x(20.5), 14 + top), { flat: true }),
    // 笠（つばの広い円錐）
    part(
      M.straw,
      union(
        ellipse(x(16.5), 9.5 + top, 8.5, 2.2),
        ellipse(x(16.5), 7.5 + top, 4, 2.6),
      ),
      { round: true },
    ),
    ...(sword === undefined ? [] : katana(hand[0], hand[1], sword)),
    part(M.kimono, segment(...shoulder, hand[0], hand[1], 3), { line: true }),
    part(M.skin, ellipse(hand[0], hand[1], 1.6, 1.6), { line: true }),
  ];
};

const heroCells = POSES.map((p) => paint(hero(p)));
writeSheet(
  `${DIR}/hero.png`,
  [{ cells: heroCells }, { cells: heroCells, mirror: true }],
  heroCells.length,
);

// ---- 化け狸 -----------------------------------------------------------------

const tanuki = ({ step = 0, squint = false, down = false }) => {
  if (down) {
    return [
      part(M.fur, ellipse(16, 27, 9, 4), { round: true }),
      part(M.belly, ellipse(16, 25.5, 5, 2.2)),
      part(M.fur, union(rect(9, 21, 11, 25), rect(20, 21, 22, 25))),
      part(M.leaf, ellipse(25, 22, 2.5, 1.6)),
      part(M.eye, union(rect(12, 28, 14, 29), rect(18, 28, 20, 29)), {
        flat: true,
      }),
    ];
  }
  const feet = step
    ? [
        [10, 1],
        [19, 0],
      ]
    : [
        [11, 0],
        [18, 1],
      ];
  return [
    // しっぽ（縞）
    part(M.fur, ellipse(7, 21, 4, 5.5), { round: true }),
    part(M.mask, union(rect(4, 20, 10, 21), rect(4, 24, 10, 25)), {
      flat: true,
    }),
    ...feet.map(([fx, lift]) =>
      part(M.mask, rect(fx, 28 - lift, fx + 3, 32 - lift), { flat: true }),
    ),
    part(M.fur, ellipse(15, 23.5, 8, 6.5), { round: true }),
    part(M.belly, ellipse(17.5, 25, 4, 4)),
    part(M.fur, ellipse(22, 16.5, 5.5, 4.8), { round: true, line: true }),
    part(M.fur, union(ellipse(19, 12, 1.6, 1.8), ellipse(24, 12, 1.6, 1.8))),
    part(M.mask, ellipse(23, 17, 3.6, 1.8), { flat: true }),
    part(M.belly, ellipse(26, 19, 2, 1.4)),
    part(M.eye, rect(27, 18, 28, 19), { flat: true }),
    part(M.belly, squint ? rect(22, 17, 26, 17.9) : rect(24, 16, 25, 17), {
      flat: true,
      light: 3,
    }),
    // 頭の葉っぱ
    part(M.leaf, union(ellipse(21, 9.5, 3, 1.6), segment(18, 11, 21, 9.5, 1)), {
      round: true,
    }),
  ];
};

const tanukiCells = [{}, { step: 1 }, { squint: true }, { down: true }].map(
  (p) => paint(tanuki(p)),
);
writeSheet(
  `${DIR}/tanuki.png`,
  [{ cells: tanukiCells }, { cells: tanukiCells, mirror: true }],
  tanukiCells.length,
);

// ---- 手裏剣と小判 --------------------------------------------------------------

/** 4 枚刃の手裏剣。angle だけ回す */
const shuriken = (angle) => {
  const blades = [0, 90, 180, 270].map((d) => {
    const a = ((d + angle) * Math.PI) / 180;
    return segment(16, 16, 16 + Math.cos(a) * 5.5, 16 - Math.sin(a) * 5.5, 2.4);
  });
  return [
    part(M.steel, union(...blades), { round: true }),
    part(M.eye, ellipse(16, 16, 0.9, 0.9), { flat: true }),
  ];
};

/** 小判。shine は光の帯の位置（-1 なら光らない） */
const koban = (shine) => [
  part(M.gold, ellipse(16, 16, 4.5, 6.5), { round: true }),
  part(M.gold, rect(14, 12, 18, 13), { flat: true, light: 1 }),
  part(M.gold, rect(14, 19, 18, 20), { flat: true, light: 1 }),
  ...(shine < 0
    ? []
    : [
        part(M.gold, segment(13 + shine, 21, 15 + shine, 11, 1.2), {
          flat: true,
          light: 3,
        }),
      ]),
];

const itemCells = [
  shuriken(0),
  shuriken(45),
  koban(-1),
  koban(0),
  koban(3),
].map(paint);
writeSheet(`${DIR}/items.png`, [{ cells: itemCells }], itemCells.length);
console.log("wrote hero.png tanuki.png items.png");
