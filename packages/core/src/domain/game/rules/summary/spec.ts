import { defineSpec } from "spec-contract";

export const spec = defineSpec("summary", {
  armed: {
    given: "剣を装備して階段の上に立っている",
    when: "画面に出す値をまとめる",
    yields: [
      "攻撃力に剣の上乗せが入る",
      "階段の上にいることと、次のレベルに要る経験値が分かる",
      "装備は持ち物に入らず、装備の欄に今の強さと傷みの残りが出る",
    ],
  },
  "equipment.worn": {
    given:
      "剣士が 1 下がって 5 回使った岩角の剣と、下がりきった鉄の盾を装備している",
    when: "画面に出す値をまとめる",
    yields: [
      "剣は今の強さ 3・元の強さ 4 で、30 回のうち 10 回残る",
      "盾は残りが 0 になる",
    ],
  },
});
