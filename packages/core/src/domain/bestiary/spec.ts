import { defineSpec } from "spec-contract";

export const spec = defineSpec("bestiary", {
  add: {
    given: "岩角の獣を 1 回倒した図鑑",
    when: "もっと大きい岩角の獣と、もっと小さい岩角の獣を倒した回を足す",
    yields: [
      "倒した回数は 3 回になる",
      "最大はいちばん大きい回、最小はいちばん小さい回になる",
    ],
  },
  "add.twice": {
    given: "ある冒険を足した図鑑",
    when: "同じ冒険をもう一度足す",
    yields: "回数も記録も変わらない",
  },
  "add.same": {
    given: "身長 250 cm の岩角の獣を倒した図鑑",
    when: "同じ大きさの回を足す",
    yields: "回数は増えるが、最大・最小は先に倒した回のまま",
  },
  parse: {
    when: "保存した図鑑・保存していない図鑑・壊れた JSON・おかしな記録の入った JSON を読む",
    yields: [
      "保存した図鑑はそのまま読める",
      "保存していないか壊れていれば、作り直す合図（undefined）",
      "形の合わないボスの記録は捨てる",
    ],
  },
});
