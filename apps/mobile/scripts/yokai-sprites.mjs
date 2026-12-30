// 試作: 敵の一部を、鳥山石燕『画図百鬼夜行』の妖怪を元にした自作のドット絵に差し替えた敵の絵を作る。
//   node apps/mobile/scripts/yokai-sprites.mjs [出力先]
//
// enemies.png と同じ並び（1 コマ 32x32、横 8 コマ、縦は ENEMIES の順）で書き、
// 眠り蜘蛛→絡新婦、サビムシ→鉄鼠、こそ泥→化け狸、オーク→鬼 の 4 段だけを描き替える。
// 石燕の絵（江戸時代・パブリックドメイン）の題材と姿の特徴だけを借り、後の作家の絵には寄せない。
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { C, ENEMIES, POSES, humanoid } from "./enemy-sprites.mjs";
import {
  box,
  diamond,
  ellipse,
  flare,
  paint,
  part,
  ramp,
  scale,
  segment,
  shift,
  union,
  writeSheet,
} from "./pixel-art.mjs";

const OUT =
  process.argv[2] ??
  resolve(
    dirname(fileURLToPath(import.meta.url)),
    "../assets/sprites/enemies-yokai.png",
  );

const Y = {
  oni: ramp("#5a1410", "#9a2a1c", "#cc4a2c", "#f49068"),
  tiger: ramp("#6a4410", "#b07a1c", "#e0aa38", "#fff0a0"),
  iron: ramp("#22262e", "#41485a", "#687088", "#a8b0c4"),
  hair: ramp("#0c0a10", "#1a1620", "#2c2634", "#4a4258"),
  kimono: ramp("#3a0e2a", "#6e1a48", "#a42c62", "#e06a96"),
  obi: ramp("#5e3e12", "#a8781e", "#e0b444", "#fff2a8"),
  face: ramp("#b89c90", "#e4d0c4", "#f8ece4", "#ffffff"),
  thread: ramp("#8a8aa0", "#c0c0d4", "#e8e8f4", "#ffffff"),
  tanuki: ramp("#3a2614", "#6a4626", "#98703e", "#c8a06a"),
  belly: ramp("#8a7050", "#c4a67a", "#e8d0a4", "#fff4d8"),
  leaf: ramp("#1e4a1a", "#2e7a28", "#4eaa3a", "#a4e070"),
  cloth: ramp("#1a3050", "#2a4a7a", "#3e6aa8", "#8ab0e0"),
  scroll: ramp("#8a7a5a", "#c8b88a", "#ece0b8", "#fff8e0"),
  beads: ramp("#2a1a10", "#4a2e1a", "#6e4628", "#a07048"),
};

/** 鬼。赤い肌、2 本の角と乱れ髪、虎の皮の腰巻き、鋲を打った金棒 */
const kanabo = (hx, hy, a) => {
  const r = (a * Math.PI) / 180;
  const [ux, uy] = [Math.cos(r), -Math.sin(r)];
  const tip = [hx + ux * 13, hy + uy * 13];
  const studs = [5, 8, 11].map((d) =>
    diamond(hx + ux * d - uy * 1.8, hy + uy * d + ux * 1.8, 0.6),
  );
  return [
    part(Y.iron, segment(hx - ux * 2, hy - uy * 2, ...tip, 3.2), {
      round: true,
      line: true,
    }),
    part(C.bone, union(...studs), { flat: true, light: 2 }),
  ];
};
const oniHead = (b) => [
  part(
    Y.hair,
    shift(union(ellipse(13.5, 9, 5, 5), segment(12, 8, 8, 14, 2.4)), 0, b),
    { round: true },
  ),
  part(Y.oni, shift(ellipse(16.8, 10.6, 4.8, 4.6), 0, b), {
    round: true,
    line: true,
  }),
  part(
    C.bone,
    shift(
      union(segment(15, 6, 14, 2, 1.6), segment(19, 6.5, 20.5, 2.5, 1.6)),
      0,
      b,
    ),
    { flat: true, light: 2 },
  ),
  part(Y.hair, shift(box(16, 7, 21, 7), 0, b), { flat: true }),
  part(C.black, shift(box(18, 9, 21, 10), 0, b), { flat: true }),
  part(C.eye, shift(box(19, 9, 20, 9), 0, b), { flat: true }),
  part(C.bone, shift(union(box(19, 13, 19, 14), box(21, 13, 21, 14)), 0, b), {
    flat: true,
    light: 3,
  }),
];
const oniBase = humanoid({
  s: 1.0,
  skin: Y.oni,
  body: Y.oni,
  legs: Y.oni,
  head: oniHead,
  weapon: "none",
  broad: 1,
});
const oni = (p) => {
  const s = 1.0;
  const b = p.b;
  const [hx, hy, angle] = [
    [19, 21 + b, 60],
    [12, 11 + b, 150],
    [23, 17 + b, -10],
  ][p.atk];
  const stripes = (x, y) => Math.floor(x + y * 0.6) % 3 === 0;
  const loin = shift(flare(21, 25, 11, 20, 1.5), 0, b);
  const parts = oniBase(p);
  const cloth = [
    part(Y.tiger, scale(loin, s), { round: true, line: true }),
    part(
      C.black,
      scale((x, y) => loin(x, y) && stripes(x, y), s),
      {
        flat: true,
      },
    ),
  ];
  const club = kanabo(hx, hy, angle).map((q) => ({
    ...q,
    shape: scale(q.shape, s),
  }));
  return p.atk === 1
    ? [...club, ...parts, ...cloth]
    : [...parts, ...cloth, ...club];
};

/** 絡新婦。着物の女の背から蜘蛛の脚が広がり、糸を垂らす */
const jorogumo = (p) => {
  const s = p.step;
  const raise = p.atk === 2 ? 3 : p.atk === 1 ? 6 : 0;
  const reach = p.atk === 2 ? 5 : p.atk === 1 ? -2 : 0;
  const b = p.b;
  const leg = (kx, ky, fx, fy) =>
    union(segment(15, 15 + b, kx, ky + b, 2), segment(kx, ky + b, fx, fy, 1.7));
  const legs = [
    leg(6, 9 - raise, 3, 22),
    leg(9, 5 - raise, 5, 14),
    leg(23, 5 - raise, 27 + reach / 2, 12),
    leg(26, 10 - raise, 29, 22),
  ];
  return [
    part(Y.thread, box(4, 0, 4, 9 - raise), { flat: true, light: 1 }),
    ...legs.map((l) => part(C.spider, l, { round: true })),
    part(Y.kimono, shift(flare(15, 30, 13, 18, 4), s * 0.5, b), {
      round: true,
    }),
    part(Y.obi, shift(box(13, 19, 19, 21), 0, b), { round: true, line: true }),
    part(
      Y.hair,
      shift(union(ellipse(14.5, 9.5, 5, 5), ellipse(12, 15, 3, 5)), 0, b),
      {
        round: true,
      },
    ),
    part(Y.face, shift(ellipse(17.2, 10.5, 3.6, 4), 0, b), {
      round: true,
      line: true,
    }),
    part(
      Y.hair,
      shift(union(box(14, 6, 20, 7), ellipse(14, 4.5, 2.5, 2)), 0, b),
      {
        round: true,
      },
    ),
    part(C.glow, shift(box(19, 10, 19, 10), 0, b), { flat: true }),
    part(C.red, shift(box(19, 13, 19, 13), 0, b), { flat: true, light: 2 }),
    part(Y.kimono, segment(16, 17 + b, 21 + reach, 18 + b - raise / 2, 2.4), {
      line: true,
    }),
    part(Y.face, ellipse(21.5 + reach, 18 + b - raise / 2, 1.3, 1.2), {
      line: true,
    }),
    ...(p.atk === 2
      ? [
          part(
            Y.thread,
            union(
              segment(23 + reach, 18 + b, 31, 16, 0.8),
              segment(23 + reach, 18 + b, 31, 21, 0.8),
            ),
            { flat: true, light: 3 },
          ),
        ]
      : []),
  ];
};

/** 鉄鼠。鉄色の毛の大鼠が、くわえた経巻を引き裂く。首に数珠 */
const tesso = (p) => {
  const lunge = p.atk === 2 ? 3 : p.atk === 1 ? -1 : 0;
  const s = p.step;
  const b = p.b * 0.5;
  return [
    part(
      Y.iron,
      union(segment(6, 26, 2, 20, 1.6), segment(2, 20, 3, 13, 1.3)),
      {
        flat: true,
      },
    ),
    part(C.pink, box(8 - s, 27, 10 - s, 30)),
    part(C.pink, box(18 + s, 27, 20 + s, 30)),
    part(Y.iron, ellipse(14 + lunge / 2, 22 + b, 9, 6.5), { round: true }),
    part(
      Y.iron,
      (x, y) =>
        ellipse(14 + lunge / 2, 22 + b, 9, 6.5)(x, y) &&
        y < 18 + b &&
        Math.floor(x) % 2 === 0,
      { flat: true, light: 3 },
    ),
    part(C.pink, box(11 + s, 27, 13 + s, 30), { line: true }),
    part(C.pink, box(21 - s + lunge, 27, 23 - s + lunge, 30), { line: true }),
    part(Y.iron, ellipse(22 + lunge, 19 + b, 5, 4.2), {
      round: true,
      line: true,
    }),
    part(
      Y.beads,
      (x, y) => {
        const on = segment(18 + lunge, 15 + b, 20 + lunge, 24 + b, 1.6)(x, y);
        return on && Math.floor(y) % 2 === 0;
      },
      { flat: true, light: 2 },
    ),
    part(C.pink, ellipse(27.5 + lunge, 20 + b, 1.4, 1.2), { flat: true }),
    part(C.pink, ellipse(20 + lunge, 14 + b, 2.2, 2.4), {
      round: true,
      line: true,
    }),
    part(C.glow, box(24 + lunge, 18 + b, 24 + lunge, 18 + b), { flat: true }),
    part(
      Y.scroll,
      p.atk === 2
        ? union(
            segment(27 + lunge, 22 + b, 31, 26, 1.6),
            segment(26 + lunge, 23 + b, 29, 30, 1.4),
          )
        : segment(24 + lunge, 23 + b, 30 + lunge, 24 + b, 2),
      { round: true, line: true },
    ),
    part(C.red, box(27 + lunge, 23 + b, 27 + lunge, 23 + b), { flat: true }),
  ];
};

/** 化け狸。二本足で立つ狸。頭に葉、白い腹、盗んだ物の風呂敷を背負う */
const tanuki = (p) => {
  const s = p.step * 1.5;
  const b = p.b;
  const bump = p.atk === 2 ? 3 : p.atk === 1 ? -1 : 0;
  return [
    part(Y.tanuki, union(segment(10, 25, 5, 27, 3.2), ellipse(5, 27, 2.4, 2)), {
      round: true,
    }),
    part(C.black, ellipse(4, 27.5, 1.6, 1.4), { flat: true }),
    part(Y.cloth, shift(ellipse(10.5, 16, 4.5, 4.8), 0, b), {
      round: true,
      line: true,
    }),
    part(
      Y.cloth,
      shift(union(box(12, 11, 13, 11), box(13, 10, 13, 10)), 0, b),
      {
        flat: true,
        light: 3,
      },
    ),
    part(Y.tanuki, box(13 - s, 25, 15 - s, 30)),
    part(Y.tanuki, ellipse(16.5 + bump / 2, 21 + b, 6, 6.5), {
      round: true,
      line: true,
    }),
    part(Y.belly, ellipse(19 + bump, 22 + b, 3.4, 4.6), {
      round: true,
      line: true,
    }),
    part(Y.tanuki, box(17 + s, 25, 19 + s, 30), { line: true }),
    part(Y.tanuki, shift(ellipse(17, 10.5, 5, 4.4), 0, b), {
      round: true,
      line: true,
    }),
    part(
      Y.tanuki,
      shift(
        union(ellipse(13.5, 6.5, 1.4, 1.4), ellipse(18.5, 6.5, 1.4, 1.4)),
        0,
        b,
      ),
      {
        round: true,
        line: true,
      },
    ),
    part(C.black, shift(ellipse(19.5, 10.5, 2.4, 1.6), 0, b), { flat: true }),
    part(Y.belly, shift(ellipse(21, 12.5, 2, 1.4), 0, b), {
      round: true,
      line: true,
    }),
    part(C.black, shift(box(22, 12, 22, 12), 0, b), { flat: true }),
    part(C.eye, shift(box(20, 10, 20, 10), 0, b), { flat: true }),
    part(
      Y.leaf,
      shift(union(diamond(16, 4.5, 2.2), segment(16, 6, 17, 7, 0.8)), 0, b),
      {
        round: true,
        line: true,
      },
    ),
    part(
      Y.tanuki,
      segment(18, 18 + b, 22 + bump, 20 + b - (p.atk === 1 ? 3 : 0), 2.2),
      {
        line: true,
      },
    ),
  ];
};

const kinds = Object.keys(ENEMIES);
const YOKAI = { orc: oni, sleeper: jorogumo, rustbug: tesso, thief: tanuki };
writeSheet(
  OUT,
  kinds.map((k) => ({
    cells: POSES.map((pose) => paint((YOKAI[k] ?? ENEMIES[k])(pose))),
  })),
  POSES.length,
);
