// 霜の大狼（霜の坑道のボス）の骨組み。描き方は boss.mjs と同じ（1 コマ 64x64、足元は 62 段目）。
// 横向きは右を向き、.front・.back に正面と背面を持つ。
// 青白い毛並みに、肩から背へ氷の棘が並び、口の両脇から氷の牙が伸びる。
// 攻撃は頭を低くして身構え（振りかぶり）、口を開けて前へ跳びかかる（振り下ろし）
import { ellipse, part, segment, union } from "../../pixel-art.mjs";
import { dot } from "../gear.mjs";
import { C, T } from "../materials.mjs";

const MID = 32;

/** 細く長い脚。付け根（x, top）から足先へ。歩きの振り sw・上がり up */
const leg = (material, x, top, sw, up, near) =>
  part(
    material,
    union(
      segment(x, top, x + sw * 0.4, top + 7, 6),
      segment(x + sw * 0.4, top + 7, x + sw, 60 - up, 4),
      ellipse(x + sw + 1.5, 61 - up, 3.8, 1.8),
    ),
    near ? { line: true, texture: T.fur } : { texture: T.fur },
  );

/** 背の氷の棘。x から右へ n 本、少しずつ高さを変えて並べる */
const spikes = (x, y, n, near) =>
  part(
    C.ice,
    union(
      ...Array.from({ length: n }, (_, i) => {
        const h = [6, 8, 5, 7, 4][i % 5];
        const sx = x + i * 5;
        return segment(sx, y, sx - 2, y - h, 2.6);
      }),
    ),
    { round: true, line: near },
  );

/** 氷の牙。付け根（x, y）から下へ、d の向きに少し曲げる */
const fang = (x, y, d, len, near) =>
  part(C.ice, segment(x, y, x + d * 1.5, y + len, 1.6), {
    flat: true,
    light: 2,
    line: near,
  });

export const frostWolf = (p) => {
  const low = [0, 4, 1][p.atk];
  const lunge = [0, -3, 6][p.atk];
  const by = 42 + p.b;
  const cx = 25 + lunge * 0.5;
  const hx = 47 + lunge;
  const hy = by - 6 + low;
  const open = p.atk === 2 ? 3 : 0;
  const legs = (near) =>
    [
      [cx - 11, near ? 1 : -1],
      [cx + 10, near ? -1 : 1],
    ].map(([x, phase]) => {
      const sw = p.step * phase * 3 + (p.atk === 2 ? (phase > 0 ? -3 : 3) : 0);
      const up = p.lift === phase ? 2 : 0;
      return leg(
        near ? C.frost : C.frostDark,
        x + (near ? 2 : 0),
        by + 4,
        sw,
        up,
        near,
      );
    });
  return [
    part(
      C.frostDark,
      union(
        segment(cx - 18, by - 2, cx - 28, by - 9 + p.step, 6),
        ellipse(cx - 29, by - 10 + p.step, 5, 4),
      ),
      { round: true, texture: T.fur },
    ),
    ...legs(false),
    part(C.frost, ellipse(cx, by, 21, 10), { round: true, texture: T.fur }),
    part(C.frostDark, ellipse(cx - 2, by - 6, 17, 4.5), {
      round: true,
      texture: T.fur,
    }),
    spikes(cx - 12, by - 8, 5, true),
    ...legs(true),
    part(C.frost, ellipse(hx - 7, hy + 2, 10.5, 9), {
      round: true,
      line: true,
      texture: T.fur,
    }),
    part(C.frost, segment(hx - 3, hy + 3, hx + 9, hy + 4, 7), {
      round: true,
      line: true,
    }),
    part(
      C.frostDark,
      segment(hx - 1, hy + 7 + open, hx + 8, hy + 7 + open, 3),
      { line: true },
    ),
    part(C.frostDark, union(segment(hx - 9, hy - 4, hx - 11, hy - 12, 3.4)), {
      round: true,
      line: true,
    }),
    fang(hx + 3, hy + 7, 1, 5 + open, true),
    fang(hx + 7, hy + 7, 1, 4 + open, true),
    part(C.dark, ellipse(hx + 10, hy + 2, 1.6, 1.4), { flat: true, light: 0 }),
    dot(C.iceGlow, Math.round(hx - 3), Math.round(hy - 1)),
    dot(C.iceGlow, Math.round(hx - 2), Math.round(hy - 1)),
  ];
};

frostWolf.front = (p) => {
  const low = [0, 4, 2][p.atk];
  const by = 42 + p.b;
  const hy = by - 5 + low;
  const open = p.atk === 2 ? 3 : 0;
  const legs = (near, gap) =>
    [-1, 1].map((d) => {
      const up = p.lift === d ? 2 : p.step === d ? 1 : 0;
      return leg(
        near ? C.frost : C.frostDark,
        MID + d * gap,
        by + 4,
        0,
        up,
        near,
      );
    });
  return [
    ...legs(false, 13),
    part(C.frost, ellipse(MID, by + 1, 19, 11), {
      round: true,
      texture: T.fur,
    }),
    ...[-1, 1].map((d) => spikes(MID + d * 11 - 4, by - 8, 2, false)),
    ...legs(true, 7),
    ...[-1, 1].map((d) =>
      part(
        C.frostDark,
        segment(MID + d * 7, hy - 5, MID + d * 10, hy - 14, 3.6),
        {
          round: true,
          line: true,
        },
      ),
    ),
    part(C.frost, ellipse(MID, hy, 12, 10), {
      round: true,
      line: true,
      texture: T.fur,
    }),
    part(C.frost, ellipse(MID, hy + 6, 6, 4.5 + open * 0.4), {
      round: true,
      line: true,
    }),
    part(C.dark, ellipse(MID, hy + 4, 2, 1.4), { flat: true, light: 0 }),
    fang(MID - 4, hy + 8, -1, 5 + open, true),
    fang(MID + 4, hy + 8, 1, 5 + open, true),
    dot(C.iceGlow, MID - 5, Math.round(hy - 2)),
    dot(C.iceGlow, MID - 4, Math.round(hy - 2)),
    dot(C.iceGlow, MID + 3, Math.round(hy - 2)),
    dot(C.iceGlow, MID + 4, Math.round(hy - 2)),
  ];
};

frostWolf.back = (p) => {
  const by = 42 + p.b;
  const hy = by - 11 + [0, 3, -1][p.atk];
  const legs = (near, gap) =>
    [-1, 1].map((d) => {
      const up = p.lift === d ? 2 : p.step === d ? 1 : 0;
      return leg(
        near ? C.frost : C.frostDark,
        MID + d * gap,
        by + 4,
        0,
        up,
        near,
      );
    });
  return [
    ...[-1, 1].map((d) =>
      part(
        C.frostDark,
        segment(MID + d * 6, hy - 3, MID + d * 9, hy - 12, 3.6),
        { round: true },
      ),
    ),
    part(C.frost, ellipse(MID, hy, 11, 7), { round: true, texture: T.fur }),
    ...legs(false, 8),
    part(C.frost, ellipse(MID, by + 1, 19, 11), {
      round: true,
      line: true,
      texture: T.fur,
    }),
    spikes(MID - 10, by - 8, 5, true),
    ...legs(true, 13),
    part(
      C.frostDark,
      union(
        segment(MID, by + 2, MID + p.step * 3, by + 12, 5),
        ellipse(MID + p.step * 3, by + 14, 5, 4),
      ),
      { round: true, line: true, texture: T.fur },
    ),
  ];
};
