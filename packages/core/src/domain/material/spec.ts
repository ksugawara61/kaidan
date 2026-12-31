import { defineSpec } from "spec-contract";

export const spec = defineSpec("material", {
  "drop.boss": {
    when: "ボスが倒れたときに落とす素材を見る",
    yields: [
      "岩角の獣は岩角 2 つと獣の毛皮 2 つ",
      "灰の竜は灰竜の鱗 3 つと灰竜の牙 1 つ",
    ],
  },
  "drop.rare": {
    when: "道中の敵が倒れたときに落とす素材を見る",
    yields: [
      "当たりの数が出たときだけ 1 つ落とす",
      "同じシードと id なら何度見ても同じ",
      "素材を持たない敵（店主）は何も落とさない",
    ],
  },
  "drop.rate": {
    when: "たくさんのシードで道中の敵が落とすかを数える",
    yields: "おおよそ RARE_DROP_PERCENT の割合で落とす",
  },
  halve: {
    given: "岩角 3 つと獣の骨 1 つ",
    when: "倒れたときに持ち帰れる分にする",
    yields: "岩角 1 つだけになる（半分を切り捨て、0 は省く）",
  },
  format: {
    given: "獣の骨 1 つと岩角 2 つ",
    when: "文にする",
    yields: "決まった順（岩角が先）で「岩角 ×2、獣の骨 ×1」になる",
  },
});
