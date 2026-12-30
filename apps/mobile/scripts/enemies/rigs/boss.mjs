// ボスの骨組み。1 コマ 64x64（ふつうの敵の 4 倍の広さ）に描き、盤面では 2×2 のマスに置く。
// 描き方はふつうの敵と同じ（部品を奥から塗り、縁に明暗、黒い輪郭）。右を向いた横向きで、足元は 62 段目。
import { box, ellipse, minus, part, segment, union } from "../../pixel-art.mjs";
import { dot, limb } from "../gear.mjs";
import { C, T } from "../materials.mjs";

/** 3 点で囲む三角形（竜の羽の膜） */
const tri = (ax, ay, bx, by, cx, cy) => (x, y) => {
  const d = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
  const u = ((bx - x) * (cy - y) - (cx - x) * (by - y)) / d;
  const v = ((cx - x) * (ay - y) - (ax - x) * (cy - y)) / d;
  return u >= 0 && v >= 0 && u + v <= 1;
};

/** 太い脚。付け根（x, top）から膝を曲げて足先へ。歩きの振り sw・上がり up */
const leg = (material, x, top, len, sw, up, near, w = 7) =>
  part(
    material,
    union(
      limb(
        x,
        top,
        x + sw * 0.5 + 1,
        top + len * 0.55,
        x + sw,
        61 - up,
        w,
        w * 0.72,
      ),
      ellipse(x + sw + 1.5, 61 - up, w * 0.5, 1.8),
    ),
    near ? { line: true } : {},
  );

/** 歩きの振りと上がり。対角の脚を組にして運ぶ */
const gait = (p, phase) => [p.step * phase * 3, p.lift === phase ? 2 : 0];

/**
 * 岩角の獣。岩のような背の盛り上がりと、前へ反った太い 2 本の角。
 * 攻撃は頭を低くして構え（振りかぶり）、角を突き出して突進する（振り下ろし）
 */
export const hornedBeast = (p) => {
  const lunge = [0, -3, 4][p.atk];
  const low = [0, 4, 2][p.atk];
  const by = 37 + p.b;
  const cx = 25 + lunge * 0.4;
  const hx = 44 + lunge;
  const hy = by + 2 + low;
  const legs = (near) =>
    [
      [cx - 12, near ? 1 : -1],
      [cx + 10, near ? -1 : 1],
    ].map(([x, phase]) => {
      const [sw, up] = gait(p, phase);
      const material = near ? C.hide : C.hideDark;
      return leg(material, x + (near ? 2 : 0), by + 5, 18, sw, up, near, 9);
    });
  const tip = p.atk === 2 ? 2 : 0;
  const horn = (dx, dy, material, near) =>
    part(
      material,
      union(
        segment(hx - 3 + dx, hy - 5 + dy, hx + 1 + dx, hy - 12 + dy, 5.5),
        segment(hx + 1 + dx, hy - 12 + dy, hx + 8 + dx, hy - 15 + dy + tip, 4),
        segment(
          hx + 8 + dx,
          hy - 15 + dy + tip,
          hx + 12 + dx,
          hy - 12 + dy + tip * 2,
          2.4,
        ),
      ),
      { round: true, line: near },
    );
  return [
    part(
      C.hideDark,
      union(
        segment(cx - 19, by - 2, cx - 23, by + 7 + p.step, 2.6),
        ellipse(cx - 23, by + 9 + p.step, 2.6, 3.2),
      ),
      { texture: T.fur },
    ),
    ...legs(false),
    horn(-4, -1, C.boneDark, false),
    part(C.hide, ellipse(cx, by, 20, 13), { round: true, texture: T.fur }),
    part(
      C.rock,
      union(
        ellipse(cx - 4, by - 9, 13, 8),
        ellipse(cx + 7, by - 8, 8, 6),
        ellipse(cx - 13, by - 5, 6, 5),
      ),
      { round: true, line: true, texture: T.mottled },
    ),
    ...legs(true),
    part(C.hide, ellipse(hx - 1, hy, 9, 8), {
      round: true,
      line: true,
      texture: T.fur,
    }),
    part(C.hide, segment(hx + 2, hy + 2, hx + 10, hy + 4, 8), { line: true }),
    part(C.pink, ellipse(hx + 12, hy + 4, 1.6, 2), { flat: true, light: 1 }),
    part(C.hideDark, ellipse(hx - 7, hy - 5, 2.6, 3.2), {
      round: true,
      line: true,
    }),
    horn(0, 0, C.bone, true),
    dot(C.glow, Math.round(hx + 3), Math.round(hy - 2)),
    dot(C.glow, Math.round(hx + 4), Math.round(hy - 2)),
  ];
};

/** 竜の羽。付け根（sx, sy）から先（tx, ty）へ骨を張り、膜の下の縁を 3 つの弧でえぐる */
const dragonWing = (sx, sy, tx, ty, flap, membrane, near) => {
  const fingers = [
    [sx - 26, sy - 2 + flap * 0.4],
    [sx - 13, sy - 4 + flap * 0.6],
  ];
  const [ex, ey] = [sx + 4, ty + 10];
  const sail = union(
    tri(sx, sy, tx, ty, fingers[0][0], fingers[0][1]),
    tri(sx, sy, tx, ty, ex, ey),
  );
  const cut = union(
    ...[0, 1].map((n) => {
      const [fx, fy] = fingers[n];
      const [gx, gy] = n === 0 ? fingers[1] : [sx, sy];
      return ellipse(
        (fx + gx) / 2,
        (fy + gy) / 2 + 2.5,
        Math.abs(gx - fx) / 2,
        4,
      );
    }),
  );
  return [
    part(membrane, minus(sail, cut), { texture: T.folds, line: near }),
    part(
      C.scale,
      union(
        segment(sx, sy, tx, ty, 2.6),
        segment(tx, ty, ex, ey, 1.6),
        ...fingers.map(([fx, fy]) => segment(tx, ty, fx, fy, 1.4)),
      ),
      { round: true, line: near },
    ),
  ];
};

/**
 * 灰の竜。灰色の鱗・太い首と尾・広げた羽。攻撃は首を引いて息を吸い（振りかぶり）、口から火を吐く（振り下ろし）
 */
export const ashDragon = (p) => {
  const back = [0, -4, 0][p.atk];
  const by = 41 + p.b;
  const cx = 24;
  const hx = 46 + back;
  const hy = 22 + (p.atk === 1 ? -3 : p.atk === 2 ? 3 : 0) + p.b * 0.5;
  const flap = [0, 2, -2, 0, 2, 0, -4, 3][p.i] ?? 0;
  const open = p.atk === 2;
  const legs = (near) =>
    [
      [cx - 9, near ? 1 : -1],
      [cx + 8, near ? -1 : 1],
    ].map(([x, phase]) => {
      const [sw, up] = gait(p, phase);
      const material = near ? C.scale : C.scaleDark;
      return leg(material, x + (near ? 2 : 0), by + 3, 14, sw, up, near, 8);
    });
  return [
    ...dragonWing(
      cx + 2,
      by - 8,
      cx - 8,
      by - 36 + flap,
      flap,
      C.wingDark,
      false,
    ),
    part(
      C.scaleDark,
      union(
        segment(cx - 12, by + 2, cx - 22, by + 9, 8),
        segment(cx - 22, by + 9, cx - 29, by + 3 + p.step, 4.5),
        segment(cx - 29, by + 3 + p.step, cx - 30, by - 5 + p.step, 2.4),
      ),
      { round: true, texture: T.plates },
    ),
    ...legs(false),
    part(C.scale, ellipse(cx, by, 16, 10), { round: true, texture: T.plates }),
    part(
      C.belly,
      minus(ellipse(cx + 3, by + 5, 13, 5), ellipse(cx + 3, by + 1, 14, 5)),
      {
        line: true,
      },
    ),
    part(
      C.scale,
      union(
        segment(cx + 9, by - 3, cx + 15, by - 13, 11),
        segment(cx + 15, by - 13, hx - 3, hy + 2, 8),
      ),
      { round: true, line: true, texture: T.plates },
    ),
    part(C.belly, segment(cx + 13, by - 4, hx - 2, hy + 5, 3), { line: true }),
    ...legs(true),
    ...dragonWing(cx + 6, by - 7, cx - 9, by - 37 + flap, flap, C.wing, true),
    part(
      C.scaleDark,
      union(
        segment(hx - 3, hy - 3, hx - 10, hy - 9, 3),
        segment(hx - 10, hy - 9, hx - 13, hy - 13, 1.8),
      ),
      { round: true, line: true },
    ),
    part(C.scale, ellipse(hx, hy, 7, 5), {
      round: true,
      line: true,
      texture: T.plates,
    }),
    part(
      C.scale,
      segment(hx + 2, hy + 0.5, hx + 10, hy + (open ? -1 : 1.5), 5.5),
      { line: true },
    ),
    ...(open
      ? [
          part(C.scale, segment(hx + 2, hy + 3.5, hx + 9, hy + 6.5, 3), {
            line: true,
          }),
          part(C.flame, ellipse(hx + 13, hy + 3, 3, 2.6), {
            flat: true,
            light: 2,
          }),
          part(C.flame, ellipse(hx + 12, hy + 3, 1.4, 1.2), {
            flat: true,
            light: 3,
          }),
        ]
      : []),
    ...(p.atk === 1
      ? [
          part(C.flame, box(hx + 10, hy + 1, hx + 11, hy + 2), {
            flat: true,
            light: 2,
          }),
        ]
      : []),
    dot(C.glow, Math.round(hx + 1), Math.round(hy - 2)),
    dot(C.glow, Math.round(hx + 2), Math.round(hy - 2)),
  ];
};
