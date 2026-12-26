import { defineSpec } from "spec-contract";

export const spec = defineSpec("items", {
  name: {
    when: "道具の名前を出す",
    yields: ["矢は本数が付く", "武器・盾は +値が付き、+0 なら付かない"],
  },
  "depth.kinds": {
    when: "地下 1 階に落ちている道具を何度も選ぶ",
    yields: "深い階から出る道具は選ばれない",
  },
  create: {
    when: "矢と武器を作る",
    yields: ["矢は 5〜12 本の束になる", "武器の +値は -1〜+2"],
  },
  summary: {
    given: "剣を装備し、パンを持っている",
    when: "持ち物の画面に出す形にまとめる",
    yields: ["装備中の剣は「外す」になる", "パンは「食べる」になる"],
  },
  bonus: {
    given: "+1 の剣と +0 の木の盾を装備している",
    when: "装備の上乗せを求める",
    yields: "攻撃に剣の強さ +1、防御に盾の強さが乗る",
  },
});
