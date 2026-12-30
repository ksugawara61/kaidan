// 人型の骨組み。右を向いた 3/4 の姿で、頭・胴・腕 2 本・脚 2 本を部品から組む。
// 歩きでは脚を前後に運び腕を振り、攻撃では利き腕（手前）で武器を振りかぶって振り下ろす。
import {
  box,
  ellipse,
  flare,
  overflow,
  part,
  scale,
  shift,
} from "../../pixel-art.mjs";
import { limb, OFFHANDS, WEAPONS } from "../gear.mjs";
import { C } from "../materials.mjs";

/** 背丈の基準の倍率。頭飾りがコマの上にはみ出さないよう少し縮める */
const HEIGHT = 0.95;

/** ひじ: 肩と手の中ほどから少し下・奥 */
const elbow = (sx, sy, hx, hy) => [(sx + hx) / 2 - 0.4, (sy + hy) / 2 + 1];

/**
 * 人型の敵を作る。
 *   s        背丈の倍率（足元を中心に広げる）
 *   build    肩幅の半分（既定 4.4）
 *   skin     肌（腕・手）
 *   torso    胴の色、torsoTexture はその模様
 *   legs     脚の色（robe なら使わない）
 *   boots    靴の色
 *   belly    太鼓腹
 *   head     heads.mjs の頭（(x, y, 口を開けるか) から部品）
 *   weapon   gear.mjs の WEAPONS の名前、weaponArgs はその追加の引数
 *   offhand  gear.mjs の OFFHANDS の名前（奥の手に持つ）
 *   robe     足元まで覆う衣の色
 *   cloak    背中のマントの色
 */
export const humanoid = ({
  s = 1,
  build = 4.4,
  skin,
  torso,
  torsoTexture,
  legs,
  boots = C.leather,
  belt = C.leather,
  belly = false,
  head,
  weapon = "none",
  weaponArgs = [],
  offhand = "none",
  robe,
  cloak,
}) => {
  const sized = (qs) =>
    qs.map((q) => ({ ...q, shape: scale(q.shape, s * HEIGHT) }));
  const weaponAt = ([hx, hy, a]) => WEAPONS[weapon](hx, hy, a, ...weaponArgs);
  return (p) => {
    const ub = p.b;
    const cx = 16.5;
    const top = 11 + ub;

    // 脚: 腰から膝、足首へ。歩きで前後に運び、上がった足は膝を曲げる
    const leg = (hx, dir, lifted) => {
      const fx = hx + p.step * dir * 2;
      const fy = 29.5 - (lifted ? 1.5 : 0);
      const kx = (hx + fx) / 2 + 0.8 + (lifted ? 0.8 : 0);
      return {
        shape: limb(hx, 20.5, kx, 25, fx, fy, 3.2, 2.8),
        boot: box(fx - 1, fy - 0.5, fx + 1.6, fy + 1.4),
      };
    };
    const back = leg(14.8, -1, p.lift === -1);
    const front = leg(18.2, 1, p.lift === 1);

    // 腕: 肩からひじ、手へ。奥の腕は歩きで振り、手前の腕は武器を構える
    const bs = [cx - build + 1.2, 12.5 + ub];
    const fs = [cx + build - 1.2, 12.5 + ub];
    const bh =
      offhand === "none" ? [13 + p.step * 1.5, 19.5 + ub] : [11.5, 17 + ub];
    // 武器を持つ手の位置と、武器を向ける角度の候補。振りかぶり・振り下ろしは、
    // 長い武器の先がコマの外で切れないよう、収まる角度まで寝かせる（棍棒・杖・大剣など）
    // 候補は [手の x, 手の y, 角度]。先頭ほど大きく振る
    const grips = [
      [[20.5 - p.step * 1.2, 19 + ub, 60]],
      [
        [13.5, 8 + ub, 150],
        [13, 9 + ub, 160],
        [12.5, 10 + ub, 170],
        [12.5, 11 + ub, 180],
        [13, 12 + ub, 190],
        [15, 12 + ub, 130],
        [15.5, 14 + ub, 120],
      ],
      [
        [24.5, 16 + ub, -10],
        [24, 16.5 + ub, -20],
        [23.5, 17 + ub, -30],
        [23, 17.5 + ub, -40],
        [22.5, 18 + ub, -50],
        [21.5, 18.5 + ub, -60],
        [20.5, 19 + ub, -70],
      ],
    ][p.atk];
    const armW = 2.4 + (build - 4.4) * 0.4;
    const swingBack = p.atk === 1;
    // 収まる候補がなければ、はみ出しの一番少ないもの
    const spill = grips.map((g) => overflow(sized(weaponAt(g))));
    const [fhx, fhy, angle] = grips[spill.indexOf(Math.min(...spill))];
    const weaponParts = weaponAt([fhx, fhy, angle]);

    const torsoShape = (x, y) =>
      y >= top && y <= 20 && Math.abs(x - cx) <= build - (y - top) * 0.12;

    const parts = [
      ...(swingBack ? weaponParts : []),
      ...(cloak
        ? [
            part(
              cloak,
              shift(flare(top, 29.5, 13, 17, 3.5), -Math.abs(p.step), 0),
              { round: true },
            ),
          ]
        : []),
      part(skin, limb(...bs, ...elbow(...bs, ...bh), ...bh, armW, armW - 0.3)),
      ...OFFHANDS[offhand](...bh),
      ...(robe
        ? []
        : [
            part(legs, back.shape, { texture: undefined }),
            part(boots, back.boot, { round: true }),
          ]),
      part(torso, torsoShape, { round: true, texture: torsoTexture }),
      ...(belly
        ? [
            part(skin, ellipse(cx + 1.5, 17 + ub, build - 0.5, 3.6), {
              round: true,
              line: true,
            }),
          ]
        : []),
      part(belt, box(cx - build + 1, 19, cx + build - 0.6, 20), { line: true }),
      ...(robe
        ? [
            part(
              robe,
              shift(
                flare(16 + ub, 30.5, cx - build + 1, cx + build - 1, 3),
                p.step * 0.5,
                0,
              ),
              {
                round: true,
                texture: (x, y, t) => (x % 3 === 0 ? t - 1 : t),
              },
            ),
          ]
        : [
            part(legs, front.shape, { line: true }),
            part(boots, front.boot, { round: true, line: true }),
          ]),
      part(skin, box(cx - 0.5, top - 1.5, cx + 1, top + 0.5), { line: true }),
      ...head(16.8, 6.8 + ub, p.atk === 2),
      part(
        skin,
        limb(...fs, ...elbow(...fs, fhx, fhy), fhx, fhy, armW, armW - 0.3),
        { line: true },
      ),
      part(skin, ellipse(fhx, fhy, 1.4, 1.4), { line: true }),
      ...(swingBack ? [] : weaponParts),
    ];
    return sized(parts);
  };
};
