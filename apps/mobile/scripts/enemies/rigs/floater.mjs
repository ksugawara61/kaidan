// 地に足の着かない敵の骨組み。flyer は羽ばたく獣、blob は伸び縮みする不定形、specter は裾の揺れる霊。
// どれも { side, front, back } を返す。正面は顔をこちらへ、背面は顔を描かない。
import {
  box,
  ellipse,
  flare,
  part,
  segment,
  shift,
  union,
} from "../../pixel-art.mjs";
import { dot } from "../gear.mjs";
import { C } from "../materials.mjs";
import { byFrame } from "../poses.mjs";

/**
 * 羽のある獣（コウモリ）。羽は指の骨と膜で描き、コマごとに上・中・下と打つ。攻撃は口を開けて急降下する
 *   body      胴・耳の色、texture はその模様
 *   membrane  羽の膜の色
 *   eye       目の色
 */
export const flyer = ({ body, texture, membrane, eye }) => {
  /** face は顔の向き: 1 右・0 正面・null 背面（顔なし） */
  const draw = (face) => (p) => {
    const flap = byFrame(p, [1, -1, 1, 0, -1, 0, -1, 1]);
    const dx = face === 1 ? [0, -2, 2][p.atk] : 0;
    const x = 16 + dx;
    // 正面は急降下でこちらへ下り、背面は向こうへ上がる
    const dive = face === null ? [0, 2, -3][p.atk] : [0, -1, 4][p.atk];
    const y = 14 + p.b + dive;
    const wing = (dir) => {
      const tip = [x + dir * 13, y - 6 * flap - 1];
      const mid = [x + dir * 7, y - 4 * flap - 3];
      return {
        bones: union(
          segment(x, y - 1, ...mid, 1.4),
          segment(...mid, ...tip, 1.2),
          segment(...mid, x + dir * 9, y + 4 - flap * 2, 1),
          segment(...mid, x + dir * 4, y + 4 - flap, 1),
        ),
        skin: (px, py) => {
          // 膜: 骨の間を埋める。下の縁は指先の間でえぐれる
          const t = (px - x) / (tip[0] - x);
          if (t < 0 || t > 1) return false;
          const edge = (a, b) => a + (b - a) * t;
          const topY =
            t < 0.55
              ? edge(y - 1, mid[1])
              : mid[1] + (tip[1] - mid[1]) * ((t - 0.55) / 0.45);
          const scallop = Math.abs(Math.sin(t * Math.PI * 3)) * 2;
          const bottomY = edge(y + 4, tip[1] + 1.5) - scallop;
          return py >= topY - 0.5 && py <= bottomY;
        },
      };
    };
    const far = wing(-1);
    const near = wing(1);
    const open = p.atk === 2;
    return [
      part(membrane, far.skin, { round: true }),
      part(body, far.bones, { flat: true, light: 0 }),
      part(
        body,
        union(
          ellipse(x, y, 3.4, 4.4),
          segment(x - 1.5, y - 3, x - 2.5, y - 6.5, 1.8),
          segment(x + 1.5, y - 3, x + 2.2, y - 6.5, 1.8),
        ),
        {
          round: true,
          line: true,
          texture,
        },
      ),
      part(membrane, near.skin, { round: true, line: true }),
      part(body, near.bones, { flat: true, light: 1 }),
      ...(face === null
        ? []
        : [
            dot(eye, x - 1 + face * 2, y - 1),
            dot(eye, x + 1 + face * 2, y - 1),
            part(
              open ? C.red : C.dark,
              box(x + face, y + 1, x + 1 + face, open ? y + 3 : y + 1),
              { flat: true },
            ),
            part(C.bone, box(x + face, y + 1, x + face, y + 2), {
              flat: true,
              light: 3,
            }),
          ]),
    ];
  };
  return { side: draw(1), front: draw(0), back: draw(null) };
};

/**
 * 不定形（ゼリー）。艶のある半透明の山が伸び縮みし、攻撃では体の一部を前へ伸ばす
 *   body     体の色、texture は中の泡
 *   eye      目の色
 */
export const blob = ({ body, texture, eye }) => {
  /** face は顔の向き: 1 右・0 正面・null 背面（顔なし） */
  const draw = (face) => (p) => {
    const squash = byFrame(p, [0, 1, 1, 0, -1, 0, -2, 2]);
    // 正面・背面は前へ伸ばす代わりに、こちら（向こう）へ膨らむように横へ広がる
    const lean = face === 1 ? [p.step, -1, 3][p.atk] : p.step * 0.5;
    const swell = face === 1 ? 0 : [0, -1, 2][p.atk];
    const [rx, ry] = [9 + squash + swell, 7.5 - squash + Math.max(0, -swell)];
    const x = face === 1 ? 15.5 + lean / 2 : 16 + lean / 2;
    const reach =
      p.atk === 2 && face === 1
        ? segment(x + 4, 30 - ry, x + 11.5, 27, 3.4)
        : () => false;
    const ex = face === null ? null : x + (face === 1 ? 2 : -2);
    return [
      part(
        body,
        union(
          ellipse(x, 30.5 - ry, rx, ry),
          box(x - rx + 1, 27, x + rx - 1, 30.5),
          reach,
        ),
        { round: true, texture },
      ),
      part(
        body,
        union(
          ellipse(x - 3, 30 - ry * 1.35, 2.4, 1.4),
          box(x - 5, 30 - ry * 0.9, x - 5, 30 - ry * 0.6),
        ),
        {
          flat: true,
          light: 3,
        },
      ),
      ...(ex === null
        ? []
        : [
            dot(eye, Math.round(ex), Math.round(30.5 - ry)),
            dot(eye, Math.round(ex + 3), Math.round(30.5 - ry)),
            part(C.dark, box(ex + 0.5, 32 - ry, ex + 2.5, 32 - ry), {
              flat: true,
            }),
          ]),
    ];
  };
  return { side: draw(1), front: draw(0), back: draw(null) };
};

/**
 * 霊。宙に浮き、裾が炎のように揺れる。攻撃では爪の手を伸ばす
 *   body   体の色
 *   eye    目の色
 */
export const specter = ({ body, eye }) => ({
  side: (p) => {
    const sway = byFrame(p, [0, 1, 1, 0, -1, 0, -1, 1]);
    const reach = [0, -2, 6][p.atk];
    const y = p.b - 1;
    const wisp = (x, yy) => {
      // 裾と肩から立ちのぼる揺らぎ。コマごとに切れ込みの位置がずれる
      const k = Math.floor(x) + sway * 2;
      const n = Math.sin(k * 12.9898) * 43758.5453;
      const depth = 22 + y + (n - Math.floor(n)) * 8;
      return yy <= depth;
    };
    const cloak = (x, yy) =>
      flare(9 + y, 30 + y, 13, 19, 6)(x + sway * 0.6, yy) && wisp(x, yy);
    return [
      part(body, cloak, {
        round: true,
        texture: (x, yy, t) => ((x + yy + sway) % 4 === 0 ? t + 1 : t),
      }),
      part(body, shift(ellipse(16.5, 8.5, 4.6, 5), 0, y), {
        round: true,
        line: true,
      }),
      part(C.dark, shift(ellipse(18.5, 9.5, 2.6, 3), 0, y), { flat: true }),
      part(eye, shift(union(box(18, 9, 18, 9), box(20, 9, 20, 9)), 0, y), {
        flat: true,
      }),
      part(body, segment(17, 15 + y, 21 + reach, 19 + y, 2.2), { line: true }),
      part(
        C.bone,
        union(
          segment(21 + reach, 19 + y, 24 + reach, 17 + y, 1),
          segment(21 + reach, 19 + y, 24 + reach, 20 + y, 1),
        ),
        {
          flat: true,
          light: 2,
        },
      ),
    ];
  },
  front: (p) => {
    const sway = byFrame(p, [0, 1, 1, 0, -1, 0, -1, 1]);
    const y = p.b - 1;
    // 攻撃では両手の爪を振り上げ（1）、こちらへ振り下ろす（2）
    const [hy, hx] = [
      [19, 7],
      [12, 8],
      [22, 5.5],
    ][p.atk];
    return [
      part(body, haze(sway, y, 12, 6), {
        round: true,
        texture: (x, yy, t) => ((x + yy + sway) % 4 === 0 ? t + 1 : t),
      }),
      part(body, shift(ellipse(16, 8.5, 4.6, 5), 0, y), {
        round: true,
        line: true,
      }),
      part(C.dark, shift(ellipse(16, 9.5, 2.8, 3), 0, y), { flat: true }),
      part(eye, shift(union(box(15, 9, 15, 9), box(17, 9, 17, 9)), 0, y), {
        flat: true,
      }),
      ...[-1, 1].flatMap((d) => [
        part(body, segment(16 + d * 3, 15 + y, 16 + d * hx, hy + y, 2.2), {
          line: true,
        }),
        part(
          C.bone,
          union(
            segment(16 + d * hx, hy + y, 16 + d * (hx + 1), hy + y + 2.5, 1),
            segment(16 + d * hx, hy + y, 16 + d * (hx - 1), hy + y + 2.5, 1),
          ),
          { flat: true, light: 2 },
        ),
      ]),
    ];
  },
  back: (p) => {
    const sway = byFrame(p, [0, 1, 1, 0, -1, 0, -1, 1]);
    const y = p.b - 1 + [0, 1, -2][p.atk];
    return [
      ...(p.atk === 0
        ? []
        : [-1, 1].map((d) =>
            part(
              body,
              segment(16 + d * 3, 15 + y, 16 + d * 7, 9 + y + p.atk * 2, 2.2),
            ),
          )),
      part(body, haze(sway, y, 12, 6), {
        round: true,
        line: true,
        texture: (x, yy, t) => ((x + yy + sway) % 4 === 0 ? t + 1 : t),
      }),
      part(body, shift(ellipse(16, 8.5, 4.6, 5), 0, y), {
        round: true,
        line: true,
        texture: (x, yy, t) => ((x + yy) % 5 === 0 ? t - 1 : t),
      }),
    ];
  },
});

/** 正面・背面の霊の体。左右対称に裾が広がり、裾の切れ込みはコマごとにずれる */
const haze = (sway, y, width, spread) => (x, yy) => {
  if (
    !flare(
      9 + y,
      30 + y,
      16 - width / 2 + 3,
      16 + width / 2 - 3,
      spread,
    )(x + sway * 0.4, yy)
  )
    return false;
  const k = Math.floor(x) + sway * 2;
  const n = Math.sin(k * 12.9898) * 43758.5453;
  return yy <= 22 + y + (n - Math.floor(n)) * 8;
};
