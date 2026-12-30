// 人型の頭。(x, y) を頭の中心として部品を返す。横（右向き）・正面・背面の 3 つを描き分ける。
// 新しい人型の敵は、ここに頭を足すか、今の頭を色を変えて使い回す（SIDE・FRONT・BACK の 3 つに同じ名前で足す）。
import {
  box,
  ellipse,
  flare,
  part,
  rect,
  segment,
  union,
} from "../pixel-art.mjs";
import { dot } from "./gear.mjs";
import { C, T } from "./materials.mjs";

/** 丸い頭の土台 */
const skull = (m, x, y, rx = 3.8, ry = 3.9, texture) =>
  part(m, ellipse(x, y, rx, ry), { round: true, line: true, texture });

/** 口。開くと暗い口の中と歯が見える */
const jaw = (x, y, open, teeth = C.bone) =>
  open
    ? [
        part(C.dark, box(x, y, x + 2, y + 1), { flat: true }),
        part(teeth, box(x, y, x + 2, y), { flat: true, light: 2 }),
      ]
    : [part(C.dark, box(x, y, x + 2, y), { flat: true })];

/** 横（右向き）の頭 */
const SIDE = {
  /** 尖った耳と鼻、歯を見せて笑う小鬼 */
  goblin:
    (skin = C.goblin) =>
    (x, y, open) => [
      part(
        skin,
        union(
          segment(x - 1, y - 0.5, x - 6, y - 3, 1.8),
          segment(x - 1, y, x - 5, y + 0.5, 1.2),
        ),
        { line: true },
      ),
      skull(skin, x, y, 3.4, 3.5),
      part(skin, ellipse(x + 3.6, y + 0.6, 1.4, 1), {
        round: true,
        line: true,
      }),
      dot(C.eye, x + 2, y - 1),
      ...jaw(x + 1, y + 2, open),
    ],
  /** 豚のような鼻と牙、太い眉の大柄な顔 */
  orc:
    (skin = C.orc) =>
    (x, y, open) => [
      part(skin, segment(x - 2.5, y - 1, x - 4.5, y - 2.5, 1.6), {
        line: true,
      }),
      skull(skin, x, y, 3.8, 3.7, undefined),
      part(C.dark, box(x - 0.5, y - 2, x + 3, y - 2), { flat: true }),
      dot(C.glow, x + 2, y - 1),
      part(C.pink, ellipse(x + 3.6, y + 0.8, 1.3, 1.1), {
        round: true,
        line: true,
      }),
      ...jaw(x + 1, y + 2.4, open),
      part(
        C.bone,
        union(
          box(x + 1, y + 1.5, x + 1, y + 2),
          box(x + 3, y + 1.5, x + 3, y + 2),
        ),
        {
          flat: true,
          light: 3,
        },
      ),
    ],
  /** 頭巾。顔は影になり、目だけが光る */
  hood:
    (cloth = C.hood) =>
    (x, y) => [
      part(
        cloth,
        union(
          ellipse(x - 0.3, y - 0.2, 4, 4.3),
          segment(x - 2, y - 1, x - 5, y + 5, 2.6),
        ),
        {
          round: true,
          line: true,
          texture: undefined,
        },
      ),
      part(C.dark, ellipse(x + 1.9, y + 0.6, 2, 2.5), { flat: true }),
      part(cloth, box(x + 1, y + 2, x + 3.5, y + 3), { flat: true, light: 1 }),
      dot(C.eye, x + 2.5, y),
    ],
  /** つばの広い三角帽子と、影の顔に光る 2 つの目 */
  hat:
    (cloth = C.robe, face = C.dark, eye = C.glow) =>
    (x, y) => [
      skull(face, x, y + 0.5, 3.2, 3.3),
      dot(eye, x + 1.5, y + 0.5),
      dot(eye, x + 3, y + 0.5),
      part(
        cloth,
        union(
          box(x - 5, y - 2.5, x + 5, y - 2),
          flare(y - 8, y - 2.5, x - 0.5, x + 0.5, 3.5),
          segment(x - 0.5, y - 8, x - 3.5, y - 8.5, 1.6),
        ),
        { round: true, line: true },
      ),
    ],
  /** 大きな禿げ頭と、牙の並ぶ大きな口 */
  ogre:
    (skin = C.ogre) =>
    (x, y, open) => [
      skull(skin, x, y, 4.2, 4, undefined),
      part(C.dark, box(x, y - 1.5, x + 3.5, y - 1.5), { flat: true }),
      dot(C.eye, x + 2.5, y - 0.5),
      part(skin, ellipse(x + 4, y + 0.5, 1.2, 1.2), {
        round: true,
        line: true,
      }),
      part(C.red, box(x + 0.5, y + 1.5, x + 3.5, open ? y + 3.5 : y + 2.5), {
        flat: true,
        light: 1,
      }),
      part(
        C.bone,
        union(
          box(x + 1, y + 1.5, x + 1, y + 2),
          box(x + 3, y + 1.5, x + 3, y + 2),
        ),
        {
          flat: true,
          light: 3,
        },
      ),
    ],
  /** 逆立つ赤毛と髭の荒くれ */
  wild:
    (skin = C.skin, hair = C.red) =>
    (x, y, open) => [
      part(
        hair,
        union(
          ellipse(x - 1.2, y - 1.5, 3.8, 3.4),
          segment(x - 2, y - 3, x - 5.5, y - 5, 1.6),
          segment(x - 2, y - 1, x - 7, y - 1, 1.6),
          segment(x - 1, y - 4, x - 1.5, y - 5.5, 1.6),
        ),
        { round: true },
      ),
      skull(skin, x + 0.3, y, 3.3, 3.5),
      part(
        hair,
        union(
          ellipse(x + 2, y + 2.8, 2.4, 1.8),
          box(x - 1, y - 3.6, x + 3, y - 2.6),
        ),
        {
          round: true,
          line: true,
        },
      ),
      dot(C.glow, x + 2, y - 1),
      ...(open
        ? [part(C.dark, box(x + 2, y + 2, x + 3, y + 2), { flat: true })]
        : []),
    ],
  /** 頭巾の奥の白い骸骨と赤い目 */
  necro:
    (cloth = C.shroud) =>
    (x, y) => [
      part(
        cloth,
        union(
          ellipse(x - 0.3, y - 0.4, 4.1, 4.4),
          segment(x - 2, y, x - 5, y + 6, 2.8),
        ),
        {
          round: true,
          line: true,
        },
      ),
      part(C.bone, ellipse(x + 1.6, y + 0.7, 2.1, 2.5), {
        round: true,
        line: true,
      }),
      dot(C.glow, x + 1.5, y),
      dot(C.glow, x + 3, y),
      part(C.dark, box(x + 1, y + 2, x + 3, y + 2), { flat: true }),
    ],
  /** 角のある黒い兜。覗き穴が赤く光る */
  helm:
    (metal = C.plate) =>
    (x, y) => [
      part(
        C.bone,
        union(
          segment(x - 2, y - 2.5, x - 4.5, y - 5.5, 1.8),
          segment(x + 1, y - 3, x + 3, y - 6, 1.8),
        ),
        {
          line: true,
        },
      ),
      skull(metal, x, y, 3.8, 4),
      part(C.dark, box(x + 0.5, y - 0.5, x + 3.5, y), { flat: true }),
      part(C.glow, box(x + 1.5, y - 0.5, x + 3, y - 0.5), { flat: true }),
      part(metal, box(x + 1, y + 2, x + 3.5, y + 3.5), {
        flat: true,
        light: 2,
      }),
    ],
  /** 鼻の下の髭と、つば付きの帽子の商人 */
  merchant:
    (skin = C.skin, hat = C.cap) =>
    (x, y) => [
      skull(skin, x, y + 0.3, 3.4, 3.5),
      part(
        C.hair,
        union(
          ellipse(x + 2.6, y + 2, 1.8, 0.9),
          ellipse(x - 2.4, y + 0.5, 1.2, 2.2),
        ),
        {
          round: true,
        },
      ),
      dot(C.dark, x + 2, y - 0.5),
      part(skin, ellipse(x + 3.6, y + 0.5, 1.1, 1.1), {
        round: true,
        line: true,
      }),
      part(
        hat,
        union(
          ellipse(x - 0.4, y - 2.4, 3.8, 2.2),
          box(x, y - 2, x + 5, y - 1.2),
        ),
        {
          round: true,
          line: true,
        },
      ),
    ],
};

/** 左右に対になる部品（耳・角・牙など）。f(向き) の向きは左が -1、右が 1 */
const pair = (f) => [f(-1), f(1)].flat();

/** 正面の頭。顔をこちらに向ける */
const FRONT = {
  goblin:
    (skin = C.goblin) =>
    (x, y, open) => [
      ...pair((d) =>
        part(skin, segment(x + d * 2, y - 0.5, x + d * 6.5, y - 3, 1.8), {
          line: true,
        }),
      ),
      skull(skin, x, y, 3.4, 3.5),
      part(skin, ellipse(x, y + 1, 1, 0.9), { round: true, line: true }),
      dot(C.eye, x - 1.5, y - 1),
      dot(C.eye, x + 1.5, y - 1),
      ...jaw(x - 1, y + 2.4, open),
    ],
  orc:
    (skin = C.orc) =>
    (x, y, open) => [
      ...pair((d) =>
        part(skin, segment(x + d * 3, y - 1, x + d * 5, y - 2.5, 1.6), {
          line: true,
        }),
      ),
      skull(skin, x, y, 3.8, 3.7),
      part(C.dark, box(x - 3, y - 2, x + 2, y - 2), { flat: true }),
      dot(C.glow, x - 2, y - 1),
      dot(C.glow, x + 1, y - 1),
      part(C.pink, ellipse(x, y + 0.8, 1.6, 1.1), { round: true, line: true }),
      ...jaw(x - 1, y + 2.4, open),
      part(
        C.bone,
        union(
          box(x - 2, y + 1.5, x - 2, y + 2),
          box(x + 2, y + 1.5, x + 2, y + 2),
        ),
        { flat: true, light: 3 },
      ),
    ],
  hood:
    (cloth = C.hood) =>
    (x, y) => [
      part(cloth, ellipse(x, y - 0.2, 4.3, 4.4), { round: true, line: true }),
      part(C.dark, ellipse(x, y + 0.8, 2.5, 2.6), { flat: true }),
      part(cloth, box(x - 2, y + 2.5, x + 2, y + 3.5), {
        flat: true,
        light: 1,
      }),
      // 縮めても消えないよう、目は 1 ドットより少し大きく取る
      part(
        C.eye,
        union(
          rect(x - 2.4, y + 0.2, x - 1.1, y + 1.4),
          rect(x + 1.1, y + 0.2, x + 2.4, y + 1.4),
        ),
        { flat: true },
      ),
    ],
  hat:
    (cloth = C.robe, face = C.dark, eye = C.glow) =>
    (x, y) => [
      skull(face, x, y + 0.5, 3.2, 3.3),
      dot(eye, x - 1.5, y + 0.5),
      dot(eye, x + 1, y + 0.5),
      part(
        cloth,
        union(
          box(x - 5, y - 2.5, x + 4, y - 2),
          flare(y - 7, y - 2.5, x - 1, x, 3.5),
          segment(x, y - 7, x + 2.5, y - 7.5, 1.6),
        ),
        { round: true, line: true },
      ),
    ],
  ogre:
    (skin = C.ogre) =>
    (x, y, open) => [
      ...pair((d) =>
        part(skin, ellipse(x + d * 4.2, y + 0.5, 1.1, 1.3), {
          round: true,
          line: true,
        }),
      ),
      skull(skin, x, y, 4.2, 4),
      part(C.dark, box(x - 3, y - 1.5, x + 2, y - 1.5), { flat: true }),
      dot(C.eye, x - 2, y - 0.5),
      dot(C.eye, x + 1, y - 0.5),
      part(C.red, box(x - 2, y + 1.5, x + 1, open ? y + 3.5 : y + 2.5), {
        flat: true,
        light: 1,
      }),
      part(
        C.bone,
        union(
          box(x - 2, y + 1.5, x - 2, y + 2),
          box(x + 1, y + 1.5, x + 1, y + 2),
        ),
        { flat: true, light: 3 },
      ),
    ],
  wild:
    (skin = C.skin, hair = C.red) =>
    (x, y, open) => [
      part(
        hair,
        union(
          ellipse(x, y - 1.6, 4.3, 3.4),
          segment(x - 2, y - 3, x - 5.5, y - 5, 1.6),
          segment(x + 2, y - 3, x + 5.5, y - 5, 1.6),
          segment(x, y - 4, x, y - 5.5, 1.6),
        ),
        { round: true },
      ),
      skull(skin, x, y, 3.3, 3.5),
      part(
        hair,
        union(
          ellipse(x, y + 2.8, 2.8, 1.8),
          box(x - 3, y - 3.6, x + 2, y - 2.6),
        ),
        { round: true, line: true },
      ),
      dot(C.glow, x - 1.5, y - 1),
      dot(C.glow, x + 1, y - 1),
      ...(open
        ? [part(C.dark, box(x - 1, y + 2, x, y + 2), { flat: true })]
        : []),
    ],
  necro:
    (cloth = C.shroud) =>
    (x, y) => [
      part(
        cloth,
        union(
          ellipse(x, y - 0.4, 4.3, 4.4),
          ...[-1, 1].map((d) => segment(x + d * 3, y, x + d * 4.5, y + 6, 2.6)),
        ),
        { round: true, line: true },
      ),
      part(C.bone, ellipse(x, y + 0.7, 2.3, 2.5), { round: true, line: true }),
      dot(C.glow, x - 1, y),
      dot(C.glow, x + 1, y),
      part(C.dark, box(x - 1, y + 2, x + 1, y + 2), { flat: true }),
    ],
  helm:
    (metal = C.plate) =>
    (x, y) => [
      ...pair((d) =>
        part(C.bone, segment(x + d * 2.8, y - 2.5, x + d * 5, y - 6, 1.8), {
          line: true,
        }),
      ),
      skull(metal, x, y, 3.8, 4),
      part(C.dark, box(x - 3, y - 0.5, x + 2, y), { flat: true }),
      part(
        C.glow,
        union(
          box(x - 2, y - 0.5, x - 1, y - 0.5),
          box(x + 0, y - 0.5, x + 1, y - 0.5),
        ),
        { flat: true },
      ),
      part(metal, box(x - 1, y + 1, x, y + 3.5), { flat: true, light: 2 }),
    ],
  merchant:
    (skin = C.skin, hat = C.cap) =>
    (x, y) => [
      skull(skin, x, y + 0.3, 3.4, 3.5),
      part(
        C.hair,
        union(
          ellipse(x - 1.2, y + 2, 1.5, 0.8),
          ellipse(x + 1.2, y + 2, 1.5, 0.8),
        ),
        { round: true },
      ),
      dot(C.dark, x - 1.5, y - 0.5),
      dot(C.dark, x + 1, y - 0.5),
      part(skin, ellipse(x, y + 0.8, 0.9, 0.9), { round: true, line: true }),
      part(
        hat,
        union(ellipse(x, y - 2.4, 3.9, 2.2), box(x - 4, y - 1.6, x + 3, y - 1)),
        { round: true, line: true },
      ),
    ],
};

/** 背面の頭。顔は見えず、後ろ頭・髪・頭巾の背を描く */
const BACK = {
  goblin:
    (skin = C.goblin) =>
    (x, y) => [
      ...pair((d) =>
        part(skin, segment(x + d * 2, y - 0.5, x + d * 6.5, y - 3, 1.8)),
      ),
      skull(skin, x, y, 3.4, 3.5, T.mottled),
    ],
  orc:
    (skin = C.orc) =>
    (x, y) => [
      ...pair((d) =>
        part(skin, segment(x + d * 3, y - 1, x + d * 5, y - 2.5, 1.6)),
      ),
      skull(skin, x, y, 3.8, 3.7, T.mottled),
      part(C.hair, ellipse(x, y - 3, 1.4, 1.2), { round: true, line: true }),
    ],
  hood:
    (cloth = C.hood) =>
    (x, y) => [
      part(
        cloth,
        union(ellipse(x, y - 0.2, 4.3, 4.4), segment(x, y, x, y + 5, 3)),
        { round: true, texture: T.folds },
      ),
    ],
  hat:
    (cloth = C.robe, face = C.dark) =>
    (x, y) => [
      skull(face, x, y + 0.5, 3.2, 3.3),
      part(
        cloth,
        union(
          box(x - 5, y - 2.5, x + 4, y - 2),
          flare(y - 7, y - 2.5, x - 1, x, 3.5),
          segment(x - 1, y - 7, x - 3.5, y - 7.5, 1.6),
        ),
        { round: true, line: true },
      ),
    ],
  ogre:
    (skin = C.ogre) =>
    (x, y) => [
      ...pair((d) =>
        part(skin, ellipse(x + d * 4.2, y + 0.5, 1.1, 1.3), { round: true }),
      ),
      skull(skin, x, y, 4.2, 4, T.mottled),
    ],
  wild:
    (skin = C.skin, hair = C.red) =>
    (x, y) => [
      part(skin, ellipse(x, y + 1.5, 3, 2), { round: true }),
      part(
        hair,
        union(
          ellipse(x, y - 0.8, 4.2, 3.9),
          segment(x - 2, y - 3, x - 5.5, y - 5, 1.6),
          segment(x + 2, y - 3, x + 5.5, y - 5, 1.6),
          segment(x, y - 4, x, y - 5.5, 1.6),
          segment(x, y + 1, x, y + 4, 2.4),
        ),
        { round: true, line: true, texture: T.fur },
      ),
    ],
  necro:
    (cloth = C.shroud) =>
    (x, y) => [
      part(
        cloth,
        union(
          ellipse(x, y - 0.4, 4.3, 4.4),
          ...[-1, 1].map((d) => segment(x + d * 3, y, x + d * 4.5, y + 6, 2.6)),
          segment(x, y, x, y + 6, 3),
        ),
        { round: true, texture: T.folds },
      ),
    ],
  helm:
    (metal = C.plate) =>
    (x, y) => [
      ...pair((d) =>
        part(C.bone, segment(x + d * 2.8, y - 2.5, x + d * 5, y - 6, 1.8)),
      ),
      skull(metal, x, y, 3.8, 4),
      part(metal, box(x - 0.5, y - 3.5, x, y + 2), { flat: true, light: 2 }),
    ],
  merchant:
    (skin = C.skin, hat = C.cap) =>
    (x, y) => [
      skull(skin, x, y + 0.3, 3.4, 3.5),
      part(C.hair, ellipse(x, y + 1, 3.3, 2.4), { round: true, line: true }),
      part(hat, ellipse(x, y - 2.4, 3.9, 2.2), { round: true, line: true }),
    ],
};

/** 人型の頭。HEADS.goblin() のように色を渡すと、side・front・back の 3 つの向きの頭を返す */
export const HEADS = Object.fromEntries(
  Object.keys(SIDE).map((name) => [
    name,
    (...args) => ({
      side: SIDE[name](...args),
      front: FRONT[name](...args),
      back: BACK[name](...args),
    }),
  ]),
);
