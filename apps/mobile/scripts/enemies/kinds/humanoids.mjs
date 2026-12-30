// 人型の敵。骨組み（rigs/humanoid.mjs）に、頭・服・持ち物を選んで渡す。
import { HEADS } from "../heads.mjs";
import { C, T } from "../materials.mjs";
import { humanoid } from "../rigs/humanoid.mjs";

/** ゴブリン。小柄で緑の肌、ぼろの服と短剣 */
export const goblin = humanoid({
  s: 0.85,
  build: 4.0,
  skin: C.goblin,
  torso: C.rag,
  torsoTexture: T.fur,
  legs: C.goblin,
  head: HEADS.goblin(),
  weapon: "dagger",
});

/** オーク。牙と豚鼻、裸の胸に革の帯、棍棒 */
export const orc = humanoid({
  s: 1.05,
  build: 4.8,
  skin: C.orc,
  torso: C.orc,
  torsoTexture: T.mottled,
  legs: C.leather,
  belt: C.rag,
  head: HEADS.orc(),
  weapon: "club",
});

/** こそ泥。黒い頭巾と外套、短剣 */
export const thief = humanoid({
  s: 0.95,
  build: 4.2,
  skin: C.skin,
  torso: C.hood,
  torsoTexture: T.folds,
  legs: C.hood,
  boots: C.dark,
  head: HEADS.hood(),
  weapon: "dagger",
  cloak: C.hood,
});

/** 魔術師。三角帽子と紫の衣、赤く光る杖 */
export const mage = humanoid({
  s: 0.95,
  build: 4.2,
  skin: C.robe,
  torso: C.robe,
  torsoTexture: T.folds,
  belt: C.gold,
  head: HEADS.hat(),
  weapon: "staff",
  weaponArgs: [C.glow],
  robe: C.robe,
});

/** 蛮族。太鼓腹の大男、毛皮の腰巻きと大きな棍棒 */
export const brute = humanoid({
  s: 1.08,
  build: 5.6,
  skin: C.ogre,
  torso: C.ogre,
  legs: C.ogre,
  belt: C.fur,
  belly: true,
  head: HEADS.ogre(),
  weapon: "bigclub",
});

/** 狂戦士。逆立つ赤毛、鎖帷子、斧 */
export const berserker = humanoid({
  s: 1.05,
  build: 4.8,
  skin: C.skin,
  torso: C.mail,
  torsoTexture: T.mail,
  legs: C.leather,
  head: HEADS.wild(),
  weapon: "axe",
});

/** 古の魔導師。頭巾の奥の骸骨、くすんだ衣、骸骨を手に持つ */
export const sorcerer = humanoid({
  s: 1.05,
  build: 4.4,
  skin: C.pale,
  torso: C.shroud,
  torsoTexture: T.folds,
  belt: C.bone,
  head: HEADS.necro(),
  weapon: "staff",
  offhand: "skull",
  robe: C.shroud,
});

/** 黒騎士。角の兜と黒い鎧、赤いマント、大剣 */
export const knight = humanoid({
  s: 1.03,
  build: 5.0,
  skin: C.plate,
  torso: C.plate,
  torsoTexture: T.plates,
  legs: C.plate,
  boots: C.plate,
  belt: C.cape,
  head: HEADS.helm(),
  weapon: "greatsword",
  cloak: C.cape,
});

/** 店主。武器を持たず、前掛けと金貨の袋で敵と見分ける */
export const shopkeeper = humanoid({
  s: 1,
  build: 4.8,
  skin: C.skin,
  torso: C.apron,
  legs: C.trousers,
  belt: C.tunic,
  head: HEADS.merchant(),
  weapon: "pouch",
});
