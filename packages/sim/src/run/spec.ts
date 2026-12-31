import { defineSpec } from "spec-contract";

export const spec = defineSpec("run", {
  "many-seeds": {
    when: "ボットに何十回か冒険させる",
    yields: [
      "どの冒険も踏破か倒れるかで終わり、手詰まりにならない",
      "どの手のあとでも不変条件が破れない",
    ],
  },
  "same-seed": {
    when: "同じシードで 2 回冒険させる",
    yields: "同じ結果になる",
  },
  "gear.parse": {
    when: "コマンドラインの工房の装備の名前を読む",
    yields: [
      "空なら持ち込まない",
      "枠に合う名前ならその装備",
      "枠に合わない名前は投げる",
    ],
  },
  "invariants.broken": {
    given: "敵が壁の中にいて、プレイヤーの HP が最大を超えている",
    when: "不変条件を確かめる",
    yields: "破れた決まりを説明つきで返す",
  },
});
