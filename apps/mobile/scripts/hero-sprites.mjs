// プレイヤーのドット絵（assets/sprites/hero.png）を職業ごとに作る。手で 1 枚ずつ描く代わりに、
// 体の部品（頭・胴・脚・マント・武器・盾）を決まった形で置き、コマごとに部品をずらして描く。
// 職業ごとに部品を差し替える（KITS）。動き（POSES）はどの職業も同じ。
//   node apps/mobile/scripts/hero-sprites.mjs
//
// 1 コマ 32x32 で、横に 8 コマ（待機 2・歩き 4・攻撃 2）、縦に向き 4 段（下・上・右・左）を
// 職業ごとに並べる（剣士・戦士・魔法使い・僧侶の順に 4 段ずつ、計 16 段）。左は右を左右反転したもの。
// 職業を選ぶ画面に出す絵として、下向きの待機の 1 コマ目を 4 倍にしたもの（assets/sprites/jobs/<職業>.png）も書く。
// - 部品ごとに、左上の縁を明るく（たいまつ寄りの暖かい色）、右下の縁を暗くして立体に見せる
// - 手前の部品の縁には暗い線を引き、全体の外側を黒い輪郭で囲む
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  ellipse,
  flare,
  minus,
  overflow,
  paint,
  part,
  ramp,
  rect,
  segment,
  shift,
  union,
  writeSheet,
} from "./pixel-art.mjs";

const ROWS = ["down", "up", "right", "left"];
const JOBS = ["swordsman", "warrior", "mage", "priest"];
const ASSETS = resolve(dirname(fileURLToPath(import.meta.url)), "../assets");

/** 職業の絵だけで使う色（影・地・明るい面・一番明るい所） */
const SKIN = ramp("#5a2e22", "#a86a4a", "#d89a72", "#ffd2a8");
const ROBE = ramp("#1e1440", "#3a2878", "#5a44b0", "#9a86e8");
const HOLY = ramp("#6a6478", "#b8b4c4", "#e8e6f0", "#ffffff");
const FUR = ramp("#2a1a10", "#4a3020", "#6e4a30", "#9a7048");
const BONE = ramp("#6a5a40", "#b8a680", "#e8dcb8", "#fff8e0");
const BEARD = ramp("#5a5a66", "#9a9aa8", "#d0d0dc", "#ffffff");
const ORB = ramp("#0a4a5a", "#1aa0b8", "#6ae0f0", "#e0ffff");

/**
 * 職業ごとの部品。head は頭（兜・角の兜・とんがり帽子・頭巾）、torso は胴と脚の色、
 * arm・hand は腕と手の色、robe があれば脚を裾で覆う、cape はマントの色（なければ付けない）、
 * weapon は武器、shield は盾（なければ空いた手を下ろす）
 */
const KITS = {
  swordsman: {
    head: "helm",
    torso: "steel",
    legs: "steel",
    belt: "leather",
    arm: "steel",
    hand: "leather",
    cape: "cape",
    weapon: "sword",
    shield: { face: "shield", back: "wood", emblem: "diamond" },
  },
  warrior: {
    head: "horned",
    torso: "leather",
    legs: "dark",
    belt: "dark",
    arm: SKIN,
    hand: "leather",
    shoulder: "steel",
    cape: FUR,
    weapon: "axe",
  },
  mage: {
    head: "hat",
    torso: ROBE,
    legs: "dark",
    belt: "gold",
    arm: ROBE,
    hand: SKIN,
    robe: ROBE,
    weapon: "staff",
  },
  priest: {
    head: "hood",
    torso: HOLY,
    legs: "dark",
    belt: "gold",
    arm: HOLY,
    hand: SKIN,
    robe: HOLY,
    weapon: "mace",
    shield: { face: HOLY, back: "steel", emblem: "cross" },
  },
};

// ---- 武器 ------------------------------------------------------------------

/** 握り（hx, hy）から角度 angle（度、右が 0・上が 90）へ伸ばす向きと、その向きの d 先・横 s の点 */
const aim = (hx, hy, angle) => {
  const a = (angle * Math.PI) / 180;
  const [ux, uy] = [Math.cos(a), -Math.sin(a)];
  const [px, py] = [-uy, ux];
  const at = (d, s = 0) => [hx + ux * d + px * s, hy + uy * d + py * s];
  return { ux, uy, px, py, at };
};

/** 剣。刃・鍔・柄・柄頭 */
const sword = (hx, hy, angle) => {
  const { ux, uy, px, py, at } = aim(hx, hy, angle);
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

/** 両手の大斧。長い柄の先に両刃の頭 */
const axe = (hx, hy, angle, grip = 0) => {
  const { at } = aim(hx, hy, angle);
  return [
    part("wood", segment(...at(-4 - grip), ...at(12 - grip), 1.8), {
      flat: true,
    }),
    part(
      "blade",
      segment(...at(9.5 - grip, -4.5), ...at(9.5 - grip, 4.5), 4.2),
      { round: true, line: true },
    ),
    part("steel", segment(...at(9.5 - grip, -1), ...at(9.5 - grip, 1), 2.2), {
      flat: true,
    }),
  ];
};

/** 長い杖。先に光る玉。grip だけ握りを先へずらす（杖を短く持つ） */
const staff = (hx, hy, angle, grip = 0) => {
  const { at } = aim(hx, hy, angle);
  return [
    part("wood", segment(...at(-7 - grip), ...at(10.5 - grip), 1.7), {
      line: true,
    }),
    part("gold", segment(...at(10 - grip), ...at(11 - grip), 2.6), {
      flat: true,
    }),
    part(ORB, ellipse(...at(12.6 - grip), 2.2, 2.2), {
      round: true,
      line: true,
    }),
  ];
};

/** 鎚矛。短い柄に丸い頭と縁の出っ張り */
const mace = (hx, hy, angle) => {
  const { at } = aim(hx, hy, angle);
  return [
    part("leather", segment(...at(-2.5), ...at(5), 1.7), { flat: true }),
    part("steel", ellipse(...at(7.5), 2.7, 2.7), { round: true, line: true }),
    part("gold", segment(...at(7.5, -2.9), ...at(7.5, 2.9), 1.2), {
      flat: true,
    }),
  ];
};

const WEAPONS = { sword, axe, staff, mace };

/** 短く持てる（握りを先へずらせる）長柄の武器 */
const LONG = new Set(["staff", "axe"]);

/**
 * 振りかぶり・振り下ろしで、武器の先がコマの外で切れないようにする。
 * 杖と斧はまず短く持ち（握りを 1 ドットずつ、最大 6 ドット先へ）、剣と鎚矛は握りを変えない。
 * それでも収まらなければ turn の向き（1 で角度を増やす・-1 で減らす）へ 10 度ずつ、最大 120 度寝かせる。
 * どれも収まらなければ、はみ出しの一番少ないもの。turn がなければ（構え）そのまま
 */
const fit = (kit, [hx, hy, angle], turn) => {
  if (!turn) return [hx, hy, angle];
  const grips = LONG.has(kit.weapon) ? 7 : 1;
  const tries = [
    ...Array.from({ length: grips }, (_, k) => [angle, k]),
    ...Array.from({ length: 12 }, (_, k) => [
      angle + turn * 10 * (k + 1),
      grips - 1,
    ]),
  ];
  const spill = tries.map(([a, g]) =>
    overflow(WEAPONS[kit.weapon](hx, hy, a, g)),
  );
  const best = spill.findIndex((n) => n === 0);
  return [
    hx,
    hy,
    ...tries[best >= 0 ? best : spill.indexOf(Math.min(...spill))],
  ];
};

// ---- 頭 --------------------------------------------------------------------

/** 3 点（ax, ay）（bx, by）（cx, cy）を結ぶ三角形（とんがり帽子） */
const triangle = (ax, ay, bx, by, cx, cy) => (x, y) => {
  const side = (x0, y0, x1, y1) => (x1 - x0) * (y - y0) - (y1 - y0) * (x - x0);
  const [d0, d1, d2] = [
    side(ax, ay, bx, by),
    side(bx, by, cx, cy),
    side(cx, cy, ax, ay),
  ];
  return (d0 >= 0 && d1 >= 0 && d2 >= 0) || (d0 <= 0 && d1 <= 0 && d2 <= 0);
};
/** 形 shape のうち y0〜y1 の帯（帽子の飾り帯・額の輪） */
const band = (shape, y0, y1) => (x, y) => shape(x, y) && y >= y0 && y <= y1;
const eye = (x, y) => rect(x, y, x + 1, y + 1);
/** 角（2 本の線をつないで少し曲げる） */
const horn = (points) =>
  points
    .slice(1)
    .map((q, i) =>
      part(BONE, segment(...points[i], ...q, 2 - i * 0.5), { line: true }),
    );

/** 正面の頭。b は上下の揺れ */
const FRONT_HEADS = {
  helm: () => [
    part("steel", ellipse(15.5, 10.5, 5.9, 5.6), { round: true, line: true }),
    part("dark", minus(rect(11, 10, 20, 11), rect(15, 9, 16, 13)), {
      flat: true,
    }),
    part("steel", rect(15, 9, 16, 13), { flat: true, light: 2 }),
    part("plume", union(ellipse(15.5, 3.5, 1.8, 2.4), rect(15, 2, 16, 6)), {
      round: true,
      line: true,
    }),
  ],
  horned: () => [
    part(SKIN, ellipse(15.5, 11.5, 4.8, 4.6), { round: true, line: true }),
    part("steel", minus(ellipse(15.5, 10.5, 5.9, 5.6), rect(0, 11, 32, 32)), {
      round: true,
      line: true,
    }),
    part("steel", rect(10, 9.5, 21, 11), { flat: true, light: 2 }),
    part("dark", union(eye(13, 12), eye(17, 12)), { flat: true }),
    part(FUR, union(rect(12, 14.5, 19, 16), ellipse(15.5, 16.5, 3.4, 1.8)), {
      round: true,
      line: true,
    }),
    ...horn([
      [10.5, 9],
      [7.5, 5.5],
      [8.5, 2],
    ]),
    ...horn([
      [20.5, 9],
      [23.5, 5.5],
      [22.5, 2],
    ]),
  ],
  hat: () => [
    part(SKIN, ellipse(15.5, 12, 4.3, 4), { round: true, line: true }),
    part("dark", union(eye(13, 11), eye(17, 11)), { flat: true }),
    part(BEARD, ellipse(15.5, 16, 3.4, 3.6), { round: true, line: true }),
    part(ROBE, ellipse(15.5, 9, 8, 1.8), { round: true, line: true }),
    part(ROBE, triangle(10.5, 8.6, 20.5, 8.6, 19.5, 0), { line: true }),
    part("gold", band(triangle(10.5, 8.6, 20.5, 8.6, 19.5, 0), 6.5, 7.8), {
      flat: true,
    }),
  ],
  hood: () => [
    part(HOLY, ellipse(15.5, 10.5, 6, 5.8), { round: true, line: true }),
    part(SKIN, ellipse(15.5, 12, 3.6, 3.4), { round: true, line: true }),
    part("dark", union(eye(14, 11), eye(16, 11)), { flat: true }),
    part("gold", band(ellipse(15.5, 10.5, 6, 5.8), 6.6, 7.8), { flat: true }),
  ],
};

/** 背面の頭 */
const BACK_HEADS = {
  helm: () => [
    part("steel", ellipse(15.5, 10.5, 5.9, 5.6), { round: true, line: true }),
    part("plume", union(ellipse(15.5, 4, 1.8, 2.6), rect(15, 2, 16, 12)), {
      round: true,
      line: true,
    }),
  ],
  horned: () => [
    part("steel", ellipse(15.5, 10.5, 5.9, 5.6), { round: true, line: true }),
    part("steel", rect(10, 9.5, 21, 11), { flat: true, light: 2 }),
    ...horn([
      [10.5, 9],
      [7.5, 5.5],
      [8.5, 2],
    ]),
    ...horn([
      [20.5, 9],
      [23.5, 5.5],
      [22.5, 2],
    ]),
  ],
  hat: () => [
    part(BEARD, ellipse(15.5, 12, 4.6, 4.2), { round: true, line: true }),
    part(ROBE, ellipse(15.5, 9, 8, 1.8), { round: true, line: true }),
    part(ROBE, triangle(10.5, 8.6, 20.5, 8.6, 11.5, 0), { line: true }),
    part("gold", band(triangle(10.5, 8.6, 20.5, 8.6, 11.5, 0), 6.5, 7.8), {
      flat: true,
    }),
  ],
  hood: () => [
    part(HOLY, ellipse(15.5, 10.5, 6, 5.8), { round: true, line: true }),
    part("gold", band(ellipse(15.5, 10.5, 6, 5.8), 6.6, 7.8), { flat: true }),
  ],
};

/** 横（右向き）の頭 */
const SIDE_HEADS = {
  helm: () => [
    part("steel", ellipse(16, 10.5, 5.6, 5.6), { round: true, line: true }),
    part("dark", rect(18, 10, 21, 11), { flat: true }),
    part("plume", union(ellipse(14, 4, 3, 2.2), ellipse(10.5, 6.5, 2, 2.5)), {
      round: true,
      line: true,
    }),
  ],
  horned: () => [
    part(FUR, ellipse(13.5, 13, 3, 2.8), { round: true }),
    part(SKIN, ellipse(17.5, 12.5, 4, 3.6), { round: true, line: true }),
    part("steel", minus(ellipse(16, 10.5, 5.6, 5.6), rect(0, 11, 32, 32)), {
      round: true,
      line: true,
    }),
    part("steel", rect(10.5, 9.5, 21.5, 11), { flat: true, light: 2 }),
    part("dark", eye(19, 12), { flat: true }),
    part(FUR, ellipse(19, 15.5, 2.6, 1.8), { round: true, line: true }),
    ...horn([
      [12.5, 8.5],
      [10, 5],
      [11, 2],
    ]),
    ...horn([
      [17.5, 7.5],
      [20, 4],
      [19, 1.5],
    ]),
  ],
  hat: () => [
    part(BEARD, ellipse(14, 12, 3.2, 3.6), { round: true }),
    part(SKIN, ellipse(17, 12, 4, 3.8), { round: true, line: true }),
    part("dark", eye(19, 11), { flat: true }),
    part(BEARD, ellipse(19, 15.5, 2.6, 3.2), { round: true, line: true }),
    part(ROBE, ellipse(16, 9, 7.5, 1.7), { round: true, line: true }),
    part(ROBE, triangle(11.5, 8.6, 20.5, 8.6, 10, 0), { line: true }),
    part("gold", band(triangle(11.5, 8.6, 20.5, 8.6, 10, 0), 6.5, 7.8), {
      flat: true,
    }),
  ],
  hood: () => [
    part(HOLY, ellipse(16, 10.5, 5.6, 5.6), { round: true, line: true }),
    part(SKIN, ellipse(18.5, 12, 2.6, 3.2), { round: true, line: true }),
    part("dark", eye(19, 11), { flat: true }),
    part("gold", band(ellipse(16, 10.5, 5.6, 5.6), 6.6, 7.8), { flat: true }),
  ],
};

/** 頭の部品を上下 b だけずらす */
const head = (heads, kit, b) =>
  heads[kit.head]().map((q) => ({ ...q, shape: shift(q.shape, 0, b) }));

// ---- 体 --------------------------------------------------------------------

/**
 * 1 コマの体の動き。body は胴から上の上下、legs は左右の足の上げ（正面・背面）か踏み出し（横）、
 * hand は武器を持つ手の位置と武器の角度、cape はマントの揺れ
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

/** 脚と靴。lift は脚を上げる高さ、dx は横へずらす量、shoe は靴の形（省けば脚に合わせる） */
const leg = (kit, x, lift, dx = 0, shoe) => [
  part(kit.legs, rect(x + dx, 23, x + 2 + dx, 29 - lift)),
  part("leather", shoe ?? rect(x - 1 + dx, 28 - lift, x + 2 + dx, 30 - lift), {
    line: true,
  }),
];

/** 盾の紋。剣士は金の菱形、僧侶は金の十字 */
const EMBLEMS = {
  diamond: (cx, cy) => (x, y) => Math.abs(x - cx) + Math.abs(y - cy) <= 2,
  cross: (cx, cy) =>
    union(
      rect(cx - 1, cy - 3, cx + 1, cy + 3),
      rect(cx - 2.5, cy - 1, cx + 2.5, cy + 1),
    ),
};

/** 腰から下を覆う裾（魔法使い・僧侶） */
const skirt = (kit, shape) =>
  kit.robe ? [part(kit.robe, shape, { round: true, line: true })] : [];

/** 正面（下向き）。武器は向かって左の手、盾（なければ空いた手）は右 */
const front = (kit) => (p) => {
  const b = p.body;
  const swing = p.swing ?? 0;
  const hands = fit(
    kit,
    {
      rest: [8, 21 + b + swing, 105],
      raise: [8, 12 + b, 125],
      strike: [10, 21 + b, -105],
    }[p.hand],
    { raise: 1, strike: -1 }[p.hand],
  );
  const [hx, hy] = hands;
  const s = -swing;
  const shield = kit.shield
    ? [
        part(
          kit.shield.face,
          shift(
            union(rect(19, 16, 25, 21), ellipse(22, 21.5, 3.5, 3.6)),
            0,
            b + s,
          ),
          { round: true, line: true },
        ),
        part("gold", shift(EMBLEMS[kit.shield.emblem](22, 20), 0, b + s), {
          round: true,
        }),
      ]
    : [
        part(kit.arm, segment(21, 17 + b, 22, 21 + b + s, 2.6), { line: true }),
        part(kit.hand, ellipse(22, 22 + b + s, 1.6, 1.4), { line: true }),
      ];
  return [
    ...(kit.cape
      ? [part(kit.cape, flare(15 + b, 25, 10, 21, 1 + p.cape))]
      : []),
    ...leg(kit, 12, p.legs[0]),
    ...leg(kit, 17, p.legs[1], 0, rect(17, 28 - p.legs[1], 20, 30 - p.legs[1])),
    ...skirt(kit, flare(22 + b, 27, 11, 20, 2)),
    part(
      kit.torso,
      shift(union(rect(11, 15, 20, 21), rect(12, 22, 19, 22)), 0, b),
      { round: true },
    ),
    part(kit.belt, shift(rect(11, 21, 20, 22), 0, b), { flat: true }),
    part("gold", shift(rect(15, 21, 16, 22), 0, b), { flat: true }),
    ...head(FRONT_HEADS, kit, b),
    part(kit.shoulder ?? kit.arm, shift(ellipse(10.5, 16.5, 2.6, 2.1), 0, b), {
      line: true,
    }),
    part(kit.shoulder ?? kit.arm, shift(ellipse(20.5, 16.5, 2.6, 2.1), 0, b), {
      line: true,
    }),
    part(kit.arm, segment(10, 17 + b, hx + 0.5, hy - 1, 2.6), { line: true }),
    part(kit.hand, ellipse(hx + 0.5, hy, 1.6, 1.4), { line: true }),
    ...WEAPONS[kit.weapon](...hands),
    ...shield,
  ];
};

/** 背面（上向き）。マントが背中を覆い、武器は向かって右、盾の裏（なければ空いた手）は左 */
const back = (kit) => (p) => {
  const b = p.body;
  const swing = p.swing ?? 0;
  const hands = fit(
    kit,
    {
      rest: [23, 21 + b - swing, 75],
      raise: [22, 12 + b, 60],
      strike: [17, 11 + b, 90],
    }[p.hand],
    { raise: -1, strike: -1 }[p.hand],
  );
  const [hx, hy] = hands;
  const weapon = WEAPONS[kit.weapon](...hands);
  const behind = p.hand === "strike";
  const shield = kit.shield
    ? [
        part(
          kit.shield.back,
          shift(
            union(rect(6, 16, 12, 21), ellipse(9, 21.5, 3.5, 3.6)),
            0,
            b + swing,
          ),
          { round: true, line: true },
        ),
        part("leather", shift(rect(6, 18, 12, 19), 0, b + swing), {
          flat: true,
        }),
      ]
    : [
        part(kit.arm, segment(10, 17 + b, 9, 21 + b + swing, 2.6), {
          line: true,
        }),
        part(kit.hand, ellipse(9, 22 + b + swing, 1.6, 1.4), { line: true }),
      ];
  return [
    ...(behind ? weapon : []),
    ...leg(kit, 12, p.legs[0]),
    ...leg(kit, 17, p.legs[1], 0, rect(17, 28 - p.legs[1], 20, 30 - p.legs[1])),
    ...skirt(kit, flare(22 + b, 27, 11, 20, 2)),
    part(kit.torso, shift(rect(11, 15, 20, 22), 0, b), { round: true }),
    ...head(BACK_HEADS, kit, b),
    ...(kit.cape
      ? [part(kit.cape, flare(15 + b, 28, 11, 20, 3 + p.cape), { line: true })]
      : []),
    part(kit.shoulder ?? kit.arm, shift(ellipse(10.5, 16.5, 2.6, 2.1), 0, b), {
      line: true,
    }),
    part(kit.shoulder ?? kit.arm, shift(ellipse(20.5, 16.5, 2.6, 2.1), 0, b), {
      line: true,
    }),
    ...shield,
    part(kit.arm, segment(21, 17 + b, hx - 0.5, hy - 1, 2.6), { line: true }),
    part(kit.hand, ellipse(hx - 0.5, hy, 1.6, 1.4), { line: true }),
    ...(behind ? [] : weapon),
  ];
};

/** 横（右向き）。手前に武器を持つ右手、奥に盾 */
const side = (kit) => (p) => {
  const b = p.body;
  const swing = p.swing ?? 0;
  const stride = (p.legs[0] - p.legs[1]) * 1.5;
  const hands = fit(
    kit,
    {
      rest: [20 + swing, 20 + b, 55],
      raise: [12, 11 + b, 150],
      strike: [22, 17 + b, 0],
    }[p.hand],
    { raise: 1, strike: -1 }[p.hand],
  );
  const [hx, hy] = hands;
  return [
    ...(kit.shield
      ? [
          part(
            kit.shield.face,
            shift(
              union(rect(19, 15, 22, 22), ellipse(20.5, 22, 2, 3)),
              -swing,
              b,
            ),
            { round: true },
          ),
        ]
      : []),
    ...leg(kit, 14, 0, -stride),
    ...(kit.cape ? [part(kit.cape, flare(15 + b, 28, 9, 13, 3 + p.cape))] : []),
    part(kit.torso, shift(rect(12, 15, 19, 21), 0, b), { round: true }),
    part(kit.belt, shift(rect(12, 21, 19, 22), 0, b), { flat: true }),
    ...leg(kit, 16, 0, stride, rect(16 + stride, 28, 19 + stride, 30)),
    ...skirt(kit, flare(22 + b, 27, 12, 19, 2)),
    ...head(SIDE_HEADS, kit, b),
    part(kit.shoulder ?? kit.arm, shift(ellipse(15, 16.5, 2.8, 2.2), 0, b), {
      line: true,
    }),
    part(kit.arm, segment(15, 17 + b, hx - 0.5, hy - 0.5, 2.6), { line: true }),
    part(kit.hand, ellipse(hx, hy, 1.6, 1.4), { line: true }),
    ...WEAPONS[kit.weapon](...hands),
  ];
};

const FIGURES = { down: front, up: back, right: side };

// ---- 並べて書き出す ----------------------------------------------------------

const FRAMES = [...POSES.idle, ...POSES.walk, ...POSES.attack];
writeSheet(
  resolve(ASSETS, "sprites/hero.png"),
  JOBS.flatMap((job) =>
    ROWS.map((dir) => ({
      mirror: dir === "left",
      cells: FRAMES.map((pose) =>
        paint(FIGURES[dir === "left" ? "right" : dir](KITS[job])(pose)),
      ),
    })),
  ),
  FRAMES.length,
);
mkdirSync(resolve(ASSETS, "sprites/jobs"), { recursive: true });
for (const job of JOBS)
  writeSheet(
    resolve(ASSETS, `sprites/jobs/${job}.png`),
    [{ cells: [paint(front(KITS[job])(POSES.idle[0]))] }],
    1,
    4,
  );
