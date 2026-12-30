// 人型でない敵。骨組み（rigs/）に色と大きさを選んで渡す。
import { C, T } from "../materials.mjs";
import { insect, spider } from "../rigs/crawler.mjs";
import { blob, flyer, specter } from "../rigs/floater.mjs";
import { quadruped } from "../rigs/quadruped.mjs";

/** ネズミ。灰色の毛並み、桃色の鼻と細い尾 */
export const rat = quadruped({
  body: C.rat,
  texture: T.fur,
  skin: C.pink,
  length: 7.5,
  height: 4.2,
  legLen: 3.5,
  tail: "thin",
  eye: C.glow,
  teeth: C.bone,
});

/** コウモリ。茶色の毛と、指の骨の透ける羽 */
export const bat = flyer({
  body: C.bat,
  texture: T.fur,
  membrane: C.membrane,
  eye: C.glow,
});

/** ゼリー。艶のある緑の粘液 */
export const jelly = blob({ body: C.jelly, texture: T.mottled, eye: C.dark });

/** サビムシ。錆色の甲と長い触角 */
export const rustbug = insect({
  shell: C.roach,
  texture: T.plates,
  legs: C.leather,
  antennae: 9,
  eye: C.glow,
});

/** 眠り蜘蛛。紫がかった毛深い体と、腹の淡い紋 */
export const sleeper = spider({
  body: C.spider,
  texture: T.fur,
  legs: C.leather,
  mark: C.bone,
  eyes: C.glow,
});

/** 吸い取り霊。青白い炎のような霊 */
export const wraith = specter({ body: C.ghost, eye: C.eye });
