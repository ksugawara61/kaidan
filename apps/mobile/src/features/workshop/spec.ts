import { defineSpec } from "spec-contract";

export const spec = defineSpec("workshop", {
  view: {
    given:
      "岩角 2 つがあり、岩角の剣は作れて、岩角の盾は持ち込み中、灰竜の剣は作れない",
    when: "工房の画面に出す形にする",
    yields: [
      "素材が「岩角 ×2」の形で並ぶ",
      "武器は攻撃、盾は防御の上乗せが出る",
      "持っていない装備は「作る」、持ち込み中は「外す」、持っているだけなら「持っていく」",
      "作れない装備のボタンは押せない",
    ],
  },
  "view.empty": {
    given: "素材を何も持ち帰っていない",
    when: "工房の画面に出す形にする",
    yields: "素材の欄に、狩りで集めて持ち帰ると出る",
  },
});
