// 骨組みで使い回す小さな形と、人型の持ち物（武器・左手の物）。
import { box, diamond, ellipse, part, segment, union } from "../pixel-art.mjs";
import { C } from "./materials.mjs";

/** 肩→ひじ→手のように 2 本の線分をつないだ手足 */
export const limb = (ax, ay, bx, by, cx, cy, w1, w2 = w1) =>
  union(segment(ax, ay, bx, by, w1), segment(bx, by, cx, cy, w2));

/** 1 ドットの光る目 */
export const dot = (material, x, y) =>
  part(material, box(x, y, x, y), { flat: true });

/** 握り（hx, hy）から角度 angle（度、右が 0・上が 90）へ d 進み、横へ s ずれた点 */
export const at = (hx, hy, angle, d, s = 0) => {
  const a = (angle * Math.PI) / 180;
  const [ux, uy] = [Math.cos(a), -Math.sin(a)];
  return [hx + ux * d - uy * s, hy + uy * d + ux * s];
};

/** 握り（hx, hy）から角度 a へ向けた武器 */
export const WEAPONS = {
  none: () => [],
  dagger: (hx, hy, a) => [
    part(C.steel, segment(...at(hx, hy, a, 1), ...at(hx, hy, a, 6.5), 1.6), {
      line: true,
    }),
    part(
      C.leather,
      segment(...at(hx, hy, a, 0.5, -1.5), ...at(hx, hy, a, 0.5, 1.5), 1),
      { flat: true },
    ),
  ],
  club: (hx, hy, a) => [
    part(C.wood, segment(...at(hx, hy, a, -1), ...at(hx, hy, a, 7), 2), {
      line: true,
    }),
    part(C.wood, ellipse(...at(hx, hy, a, 9.5), 2.8, 2.8), {
      round: true,
      line: true,
    }),
  ],
  bigclub: (hx, hy, a) => [
    part(C.wood, segment(...at(hx, hy, a, -1.5), ...at(hx, hy, a, 7), 2.4), {
      line: true,
    }),
    part(
      C.wood,
      union(
        ellipse(...at(hx, hy, a, 10.5), 3.6, 3.6),
        segment(...at(hx, hy, a, 7), ...at(hx, hy, a, 10.5), 4.6),
      ),
      { round: true, line: true },
    ),
    part(
      C.bone,
      union(
        diamond(...at(hx, hy, a, 9.5, 2.6), 0.8),
        diamond(...at(hx, hy, a, 12, -1.4), 0.8),
      ),
      { flat: true, light: 2 },
    ),
  ],
  staff: (hx, hy, a, orb = C.orb) => [
    part(C.wood, segment(...at(hx, hy, a, -7), ...at(hx, hy, a, 9), 1.5), {
      line: true,
    }),
    part(orb, ellipse(...at(hx, hy, a, 10.5), 1.9, 1.9), {
      round: true,
      line: true,
    }),
  ],
  axe: (hx, hy, a) => [
    part(C.wood, segment(...at(hx, hy, a, -1.5), ...at(hx, hy, a, 9.5), 1.6), {
      line: true,
    }),
    part(
      C.steel,
      union(
        ellipse(...at(hx, hy, a, 8, 2.6), 2.6, 2.6),
        segment(...at(hx, hy, a, 7, 0), ...at(hx, hy, a, 7, 3.5), 2.6),
      ),
      { line: true },
    ),
  ],
  greatsword: (hx, hy, a) => [
    part(C.plate, segment(...at(hx, hy, a, -3), ...at(hx, hy, a, 0.5), 1.8), {
      flat: true,
    }),
    part(C.steel, segment(...at(hx, hy, a, 1.5), ...at(hx, hy, a, 15.5), 2.8), {
      line: true,
    }),
    part(C.glow, segment(...at(hx, hy, a, 3), ...at(hx, hy, a, 13.5), 0.7), {
      flat: true,
      light: 1,
    }),
    part(
      C.plate,
      segment(...at(hx, hy, a, 1, -3.2), ...at(hx, hy, a, 1, 3.2), 1.6),
      { round: true },
    ),
  ],
  pouch: (hx, hy) => [
    part(C.leather, ellipse(hx + 0.5, hy + 2.5, 2.6, 2.8), {
      round: true,
      line: true,
    }),
    part(C.gold, diamond(hx + 0.5, hy + 2.6, 1), { flat: true, light: 3 }),
  ],
};

/** 奥の手（左手）に持つ物。hx, hy は手の位置 */
export const OFFHANDS = {
  none: () => [],
  skull: (hx, hy) => [
    part(C.bone, ellipse(hx + 0.5, hy - 0.5, 2.2, 2), {
      round: true,
      line: true,
    }),
    dot(C.dark, hx + 1, hy - 0.5),
  ],
  lantern: (hx, hy) => [
    part(C.steel, box(hx - 1, hy + 1, hx + 1, hy + 4), { line: true }),
    dot(C.eye, hx, hy + 2.5),
  ],
};
