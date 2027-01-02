// 苔の大蛙（水苔の岩屋のボス）の骨組み。描き方は boss.mjs と同じ（1 コマ 64x64、足元は 62 段目）。
// 横向きは右を向き、.front・.back に正面と背面を持つ。
// 低く平たい体に苔の生えた背、太く折りたたんだ後ろ脚、頭の上に飛び出した目。
// 攻撃は身を低くして後ろ脚をたわめ（振りかぶり）、前へ伸び上がって跳ぶ（振り下ろし）
import { ellipse, minus, part, segment, union } from "../../pixel-art.mjs";
import { dot } from "../gear.mjs";
import { C, T } from "../materials.mjs";

const MID = 32;

/** 構えの深さ（身を低くする量）と跳びの高さ。攻撃のコマだけ */
const crouch = (p) => [0, 4, -3][p.atk];
const reach = (p) => [0, -2, 6][p.atk];

/** 背の苔のかたまり。体の上側に小さな房が不揃いに生える */
const moss = (x, y, spread, near) =>
  part(
    C.moss,
    union(
      ellipse(x - spread * 0.7, y + 1.5, spread * 0.3, 2.6),
      ellipse(x - spread * 0.2, y - 0.5, spread * 0.32, 3),
      ellipse(x + spread * 0.35, y, spread * 0.28, 2.8),
      ellipse(x + spread * 0.8, y + 2, spread * 0.22, 2.2),
    ),
    { round: true, line: near, texture: T.fur },
  );

/** 折りたたんだ後ろ脚。腿（付け根 x, y）から膝を前へ出し、足先は後ろの地面に付く。伸び上がると足先が離れる */
const hindLeg = (material, x, y, p, near) => {
  const up = p.atk === 2 ? 5 : p.lift === (near ? 1 : -1) ? 2 : 0;
  const knee = x + 9 - (p.atk === 1 ? 2 : 0);
  return part(
    material,
    union(
      ellipse(x, y, 11, 9 - (p.atk === 1 ? 1 : 0)),
      segment(knee, y + 4, x - 6, 60 - up, 5),
      ellipse(x - 8, 61 - up, 6, 1.8),
    ),
    { round: true, line: near, texture: T.mottled },
  );
};

/** 細い前脚。肩（x, y）から地面へ */
const foreLeg = (material, x, y, p, near) => {
  const sw = p.step * (near ? 1 : -1) * 2 + (p.atk === 2 ? 4 : 0);
  const up = p.atk === 2 ? 4 : 0;
  return part(
    material,
    union(
      segment(x, y, x + sw, 60 - up, 3.2),
      ellipse(x + sw + 1.5, 61 - up, 3.4, 1.6),
    ),
    near ? { line: true } : {},
  );
};

/** 飛び出した目。金色の目玉と黒い瞳 */
const eye = (x, y, near) => [
  part(C.toad, ellipse(x, y, 4, 3.6), { round: true, line: near }),
  part(C.eye, ellipse(x + 0.5, y - 0.3, 2.4, 2.2), { flat: true, light: 2 }),
  dot(C.dark, Math.round(x + 1), Math.round(y)),
];

export const mossToad = (p) => {
  const by = 43 + p.b + crouch(p) - (p.atk === 2 ? 4 : 0);
  const cx = 27 + reach(p) * 0.6;
  const hx = 45 + reach(p);
  const hy = by - 2 - (p.atk === 2 ? 2 : 0);
  return [
    hindLeg(C.toadDark, cx - 8, by + 2, p, false),
    foreLeg(C.toadDark, hx - 6, by + 4, p, false),
    part(C.toad, ellipse(cx, by, 21, 13), { round: true, texture: T.mottled }),
    part(
      C.toadBelly,
      minus(ellipse(cx + 5, by + 7, 17, 7), ellipse(cx + 3, by + 2, 19, 7)),
      {
        line: true,
      },
    ),
    part(C.toad, ellipse(hx - 2, hy, 12, 9), {
      round: true,
      line: true,
      texture: T.mottled,
    }),
    part(
      C.dark,
      segment(hx - 6, hy + 3, hx + 8, hy + 2 + (p.atk === 2 ? 2 : 0), 1),
      {
        flat: true,
        light: 1,
      },
    ),
    moss(cx - 3, by - 11, 16, true),
    hindLeg(C.toad, cx - 5, by + 3, p, true),
    foreLeg(C.toad, hx - 3, by + 5, p, true),
    ...eye(hx - 4, hy - 7, true),
  ];
};

mossToad.front = (p) => {
  const by = 44 + p.b + crouch(p) - (p.atk === 2 ? 4 : 0);
  const hy = by - 3 - (p.atk === 2 ? 2 : 0);
  const spread = p.atk === 1 ? 2 : 0;
  return [
    ...[-1, 1].map((d) =>
      part(
        C.toadDark,
        union(
          ellipse(MID + d * (18 + spread), by + 4, 9, 8),
          segment(
            MID + d * (19 + spread),
            by + 6,
            MID + d * (22 + spread),
            60 - (p.atk === 2 ? 4 : 0),
            4,
          ),
          ellipse(MID + d * (23 + spread), 61 - (p.atk === 2 ? 4 : 0), 5, 1.8),
        ),
        { round: true, texture: T.mottled },
      ),
    ),
    part(C.toad, ellipse(MID, by, 22, 13), { round: true, texture: T.mottled }),
    part(C.toadBelly, ellipse(MID, by + 6, 14, 7), { round: true, line: true }),
    ...[-1, 1].map((d) => {
      const up = p.lift === d ? 2 : p.atk === 2 ? 4 : 0;
      return part(
        C.toad,
        union(
          segment(MID + d * 8, by + 5, MID + d * 10, 60 - up, 3.2),
          ellipse(MID + d * 11, 61 - up, 3.6, 1.6),
        ),
        { line: true },
      );
    }),
    part(C.toad, ellipse(MID, hy, 16, 9), {
      round: true,
      line: true,
      texture: T.mottled,
    }),
    part(C.dark, segment(MID - 9, hy + 4, MID + 9, hy + 4, 1), {
      flat: true,
      light: 1,
    }),
    moss(MID, hy - 8, 12, true),
    ...eye(MID - 9, hy - 8, true),
    ...eye(MID + 8, hy - 8, true),
  ];
};

mossToad.back = (p) => {
  const by = 44 + p.b + crouch(p) - (p.atk === 2 ? 4 : 0);
  const hy = by - 8 - (p.atk === 2 ? 2 : 0);
  return [
    ...[-1, 1].map((d) => eye(MID + d * 8, hy - 4, false)).flat(),
    part(C.toad, ellipse(MID, hy, 13, 7), { round: true, texture: T.mottled }),
    ...[-1, 1].map((d) =>
      part(
        C.toad,
        union(
          ellipse(MID + d * 15, by + 5, 9, 8),
          segment(
            MID + d * 15,
            by + 8,
            MID + d * 21,
            60 - (p.atk === 2 ? 5 : 0),
            4.5,
          ),
          ellipse(MID + d * 22, 61 - (p.atk === 2 ? 5 : 0), 6, 1.8),
        ),
        { round: true, line: true, texture: T.mottled },
      ),
    ),
    part(C.toad, ellipse(MID, by + 1, 21, 13), {
      round: true,
      line: true,
      texture: T.mottled,
    }),
    moss(MID, by - 8, 18, true),
  ];
};
