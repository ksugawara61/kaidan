// 地を這う虫の骨組み。insect は 6 本脚と長い触角、spider は 8 本脚と大きな腹。
// 歩きは脚を 1 本おきに組にして運び（三脚歩行）、攻撃は大顎・牙を開いて前へ出る。
import { box, ellipse, part, segment, union } from "../../pixel-art.mjs";
import { dot, limb } from "../gear.mjs";
import { C } from "../materials.mjs";

/** 1 本おきに組にした脚の運び。i 番目の脚の前後のずれと上がり */
const gait = (p, i) => {
  const side = i % 2 === 0 ? 1 : -1;
  return { dx: p.step * side * 1.4, up: p.lift === side ? 1.4 : 0 };
};

/**
 * 甲虫・ゴキブリの類。
 *   shell    背の甲の色、texture はその模様
 *   legs     脚・触角の色
 *   antennae 触角の長さ（0 でなし）
 *   eye      目の色
 */
export const insect =
  ({ shell, texture, legs, antennae = 9, eye }) =>
  (p) => {
    const lunge = [0, -1, 3][p.atk];
    const y = 23 + p.b * 0.5;
    const hx = 25 + lunge;
    const sway = [0, 1, 1, 0, -1, 0, -2, 2][p.i];
    const legAt = (x, i, near) => {
      const { dx, up } = gait(p, i);
      return part(
        legs,
        limb(
          x,
          y + 2,
          x + dx + (near ? 1.5 : -1),
          y + 1 - up,
          x + dx * 1.5 + (near ? 2.5 : -0.5),
          30.5 - up,
          1.3,
          1.1,
        ),
        {
          flat: !near,
          line: near,
        },
      );
    };
    const open = p.atk === 2;
    return [
      ...[9, 15, 21].map((x, i) => legAt(x, i, false)),
      ...(antennae
        ? [
            part(
              legs,
              union(
                segment(
                  hx + 1,
                  y - 2,
                  hx + 3 + sway * 0.5,
                  y - antennae * 0.6,
                  0.9,
                ),
                segment(
                  hx + 3 + sway * 0.5,
                  y - antennae * 0.6,
                  hx + 5 + sway,
                  y - antennae,
                  0.9,
                ),
                segment(hx, y - 2, hx - 1, y - antennae * 0.7, 0.9),
                segment(
                  hx - 1,
                  y - antennae * 0.7,
                  hx + 1 - sway,
                  y - antennae * 1.1,
                  0.9,
                ),
              ),
              { flat: true, light: 2 },
            ),
          ]
        : []),
      part(shell, ellipse(hx - 1.5, y + 0.5, 3, 2.8), {
        round: true,
        line: true,
      }),
      part(shell, ellipse(14 + lunge * 0.3, y, 10, 5.2), {
        round: true,
        line: true,
        texture,
      }),
      part(shell, segment(6 + lunge * 0.3, y - 2, 21 + lunge * 0.3, y - 3, 1), {
        flat: true,
        light: 3,
      }),
      part(C.dark, box(15 + lunge * 0.3, y - 4, 15 + lunge * 0.3, y + 4), {
        flat: true,
      }),
      ...[10, 16, 22].map((x, i) => legAt(x, i + 1, true)),
      dot(eye, Math.round(hx), Math.round(y - 0.5)),
      part(
        legs,
        union(
          segment(hx + 1, y + 1.5, hx + 3.5, y + (open ? 0 : 1.5), 1),
          segment(hx + 1, y + 2.5, hx + 3.5, y + (open ? 4 : 2.5), 1),
        ),
        { flat: true, light: 3 },
      ),
    ];
  };

/**
 * 蜘蛛。
 *   body    頭胸部と腹の色、texture は腹の模様
 *   legs    脚の色
 *   mark    腹の紋の色
 *   eyes    目の色（いくつも並ぶ）
 */
export const spider =
  ({ body, texture, legs, mark, eyes }) =>
  (p) => {
    const y = 22 + p.b * 0.5;
    const raise = [0, 6, 2][p.atk];
    const reach = [0, -1, 3][p.atk];
    // 手前と奥に 4 本ずつ。膝を高く上げ、足先は外へ開く
    const KNEES = [6, 11, 20, 25];
    const legAt = (i, near) => {
      const { dx, up } = gait(p, i + (near ? 1 : 0));
      const front = i >= 2;
      const lift = i === 3 ? raise : 0;
      const kx = KNEES[i] + dx + (near ? 1 : -1) + (front ? reach : 0);
      const ky = y - 7 - lift - (near ? 0 : 1);
      const fx = kx + (front ? 3 : -3);
      return part(
        legs,
        limb(
          17 + (near ? 0.5 : -0.5),
          y + 1,
          kx,
          ky,
          fx,
          30.5 - up - lift * 1.2,
          1.4,
          1.1,
        ),
        {
          flat: true,
          light: near ? 2 : 0,
        },
      );
    };
    // 脚はどれも体の奥に描き、体の縁から生えて見えるようにする（手前の脚は明るく）
    return [
      ...[0, 1, 2, 3].map((i) => legAt(i, false)),
      ...[0, 1, 2, 3].map((i) => legAt(i, true)),
      part(body, ellipse(10, y - 0.5, 7, 5.8), {
        round: true,
        line: true,
        texture,
      }),
      part(
        mark,
        union(
          ellipse(9.5, y - 1.5, 2.4, 1.2),
          ellipse(8, y + 1.5, 1.4, 0.8),
          ellipse(11.5, y + 1.5, 1.4, 0.8),
        ),
        {
          flat: true,
          light: 2,
        },
      ),
      part(body, ellipse(20 + reach * 0.5, y + 0.5, 4.4, 3.8), {
        round: true,
        line: true,
      }),
      part(
        eyes,
        union(
          box(22 + reach, y - 1, 22 + reach, y - 1),
          box(23 + reach, y, 23 + reach, y),
          box(21 + reach, y - 2, 21 + reach, y - 2),
        ),
        {
          flat: true,
        },
      ),
      part(
        C.bone,
        union(box(24 + reach, y + 2, 24 + reach, y + (p.atk === 2 ? 4 : 3))),
        { flat: true, light: 2 },
      ),
    ];
  };
