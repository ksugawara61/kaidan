// 四つ足の獣の骨組み。胴・頭・尾と 4 本の脚。歩きは対角の脚を組にして運び、攻撃は頭を突き出して噛む。
// 横（右向き）・正面・背面の 3 つの向きを描く。正面は頭を手前に、背面は尻と尾を手前に置く。
import { box, ellipse, part, segment, union } from "../../pixel-art.mjs";
import { dot, limb } from "../gear.mjs";
import { C } from "../materials.mjs";

/**
 * 四つ足の獣を作る。
 *   body    胴と頭の色、texture はその模様
 *   skin    鼻先・耳・足・尾の色
 *   length  胴の長さの半分（既定 8）
 *   height  胴の高さの半分（既定 4.5）
 *   legLen  脚の長さ（既定 5）
 *   tail    尾の形 "thin"（ネズミ）か "bushy"（犬・狐）
 *   eye     目の色
 * 返すのは { side, front, back }。どれもコマの動き（poses.mjs）から部品を返す
 */
export const quadruped = ({
  body,
  texture,
  skin,
  length = 8,
  height = 4.5,
  legLen = 5,
  tail = "thin",
  eye,
  teeth,
}) => {
  const side = (p) => {
    const lunge = [0, -1, 3][p.atk];
    const by = 30 - legLen - height + p.b * 0.5;
    const cx = 14;
    const hx = cx + length + 1 + lunge;
    const hy = by - 1 + (p.atk === 1 ? 1 : 0);
    // 対角の組（手前の前脚と奥の後脚）を同じ向きに運ぶ
    const legAt = (x, phase, near) => {
      const sw = p.step * phase * 1.6;
      const up = p.lift === phase ? 1.2 : 0;
      const top = by + height * 0.4;
      const footX = x + sw;
      return part(
        skin,
        limb(
          x,
          top,
          x + sw * 0.5 + 0.5,
          top + legLen * 0.55,
          footX,
          30.5 - up,
          2,
          1.6,
        ),
        near ? { line: true } : {},
      );
    };
    const tailShape =
      tail === "thin"
        ? union(
            segment(
              cx - length + 1,
              by + 1,
              cx - length - 3,
              by - 1 + p.step,
              1.3,
            ),
            segment(
              cx - length - 3,
              by - 1 + p.step,
              cx - length - 4,
              by - 6,
              1.1,
            ),
          )
        : union(
            segment(cx - length + 1, by, cx - length - 3, by - 3 + p.step, 2.6),
            ellipse(cx - length - 3.5, by - 3.5 + p.step, 1.8, 2.4),
          );
    const open = p.atk === 2;
    return [
      part(tail === "thin" ? skin : body, tailShape, {
        round: tail !== "thin",
        texture: tail === "thin" ? undefined : texture,
      }),
      legAt(cx - length * 0.55 + 1, -1, false),
      legAt(cx + length * 0.55, 1, false),
      part(body, ellipse(cx + lunge * 0.3, by, length, height), {
        round: true,
        texture,
      }),
      legAt(cx - length * 0.55 + 2, 1, true),
      legAt(cx + length * 0.55 + 1, -1, true),
      part(body, ellipse(hx - 1, hy, 3.6, 3), {
        round: true,
        line: true,
        texture,
      }),
      part(body, segment(hx, hy + 0.5, hx + 3.5, hy + (open ? -0.5 : 1), 2.6), {
        line: true,
      }),
      ...(open
        ? [
            part(body, segment(hx, hy + 1.5, hx + 3, hy + 3, 1.4), {
              line: true,
            }),
            part(teeth, box(hx + 2, hy + 1, hx + 3, hy + 1), {
              flat: true,
              light: 3,
            }),
          ]
        : []),
      part(skin, ellipse(hx + 4.3, hy + (open ? -0.6 : 0.8), 0.9, 0.9), {
        flat: true,
        light: 1,
      }),
      part(skin, ellipse(hx - 2.5, hy - 3, 1.5, 1.8), {
        round: true,
        line: true,
      }),
      dot(eye, Math.round(hx + 0.5), Math.round(hy - 1)),
    ];
  };

  // ---- 正面・背面 ----------------------------------------------------------
  const cx = 16;
  const top = (p) => 30 - legLen - height + p.b * 0.5;
  /** 左右の脚。歩きでは向かって左・右を交互に上げる */
  const legPair = (p, y, gap, near) =>
    [
      [cx - gap, 1],
      [cx + gap, -1],
    ].map(([x, phase]) => {
      const up = p.lift === phase ? 1.2 : p.step === phase ? 0.6 : 0;
      return part(skin, segment(x, y, x, 30 - up, near ? 2.2 : 1.8), {
        line: near,
        flat: !near,
        light: 0,
      });
    });
  const ears = (y, gap) =>
    [-1, 1].map((d) =>
      part(skin, ellipse(cx + d * gap, y, 1.7, 2), {
        round: true,
        line: true,
      }),
    );

  /** 正面（こちら向き）。胴の手前に頭、攻撃では頭を下げて噛みつく */
  const front = (p) => {
    const by = top(p);
    const hy = by + [1.5, 0.5, 2.5][p.atk];
    const hr = p.atk === 2 ? 4.8 : 4.4;
    const open = p.atk === 2;
    const thin = tail === "thin";
    return [
      part(
        thin ? skin : body,
        thin
          ? union(
              segment(cx + 2, by - 2, cx + 5, by - 5 + p.step, 1.2),
              segment(cx + 5, by - 5 + p.step, cx + 4, by - 8, 1.1),
            )
          : ellipse(cx + 4, by - 4 + p.step, 2, 2.6),
        { round: !thin, texture: thin ? undefined : texture },
      ),
      ...legPair(p, by + height - 1.5, 4, false),
      part(body, ellipse(cx, by - 1, height + 2.5, height), {
        round: true,
        texture,
      }),
      ...legPair(p, by + height - 1, 3.2, true),
      ...ears(hy - 3.4, 3.6),
      part(body, ellipse(cx, hy, hr, 3.6), {
        round: true,
        line: true,
        texture,
      }),
      part(body, ellipse(cx, hy + 1.6, 2.2, 1.4), { flat: true, light: 3 }),
      dot(eye, cx - 2, Math.round(hy - 1)),
      dot(eye, cx + 1, Math.round(hy - 1)),
      ...(open
        ? [
            part(C.dark, box(cx - 1, hy + 1, cx, hy + 2.5), { flat: true }),
            part(teeth, box(cx - 1, hy + 1, cx, hy + 1), {
              flat: true,
              light: 3,
            }),
          ]
        : [
            part(skin, ellipse(cx - 0.5, hy + 1.2, 1, 0.8), {
              flat: true,
              light: 1,
            }),
          ]),
    ];
  };

  /** 背面（向こう向き）。尻と尾が手前、頭と耳が胴の向こうに覗く。攻撃では頭を向こうへ突き出す */
  const back = (p) => {
    const by = top(p);
    const hy = by - height + [0.5, 1, -1][p.atk];
    const thin = tail === "thin";
    return [
      ...ears(hy - 2, 3),
      part(body, ellipse(cx, hy, 3.4, 2.6), { round: true, texture }),
      ...legPair(p, by + height - 1.5, 4, false),
      part(body, ellipse(cx, by, height + 2.5, height + 0.5), {
        round: true,
        line: true,
        texture,
      }),
      ...legPair(p, by + height - 1, 3, true),
      part(
        thin ? skin : body,
        thin
          ? union(
              segment(cx, by + 2, cx + 3, by + 4.5, 1.3),
              segment(cx + 3, by + 4.5, cx + 7, by + 3 + p.step, 1.1),
            )
          : ellipse(cx + p.step * 0.5, by + 1, 2.2, 3),
        { round: !thin, line: true, texture: thin ? undefined : texture },
      ),
    ];
  };

  return { side, front, back };
};
