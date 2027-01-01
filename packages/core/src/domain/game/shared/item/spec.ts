import { defineSpec } from "spec-contract";

export const spec = defineSpec("items", {
  name: {
    when: "道具の名前を出す",
    yields: [
      "矢は本数が付く",
      "武器・盾は傷んで下がった分が付き、傷んでいなければ付かない",
    ],
  },
  "depth.kinds": {
    when: "地下 1 階に落ちている道具を何度も選ぶ",
    yields: [
      "深い階から出る道具は選ばれない",
      "武器・盾は落ちておらず、砥石は落ちている",
    ],
  },
  create: {
    when: "矢と剣を作る",
    yields: ["矢は 5〜12 本の束になる", "剣は傷んでいない"],
  },
  bonus: {
    given: "1 傷んだ剣と、傷んでいない木の盾を装備している",
    when: "装備の上乗せを求める",
    yields: "攻撃に剣の強さ -1、防御に盾の強さが乗る",
  },
});
