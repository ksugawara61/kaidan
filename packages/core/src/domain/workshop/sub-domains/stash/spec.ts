import { defineSpec } from "spec-contract";

export const spec = defineSpec("stash", {
  bank: {
    given: "岩角 1 つを持っている倉庫",
    when: "岩角 2 つを持ち帰った冒険を足す",
    yields: ["岩角は 3 つになる", "その冒険を足したことを覚える"],
  },
  "bank.twice": {
    given: "ある冒険の素材を足したあとの倉庫",
    when: "同じ冒険をもう一度足す",
    yields: "素材は増えない",
  },
  "parse.broken": {
    when: "壊れた JSON・ない値・おかしな数の入った JSON を読む",
    yields: [
      "壊れているかないときは空の倉庫",
      "おかしな数の素材は捨てる",
      "知らない装備と、作っていない装備の持ち込みは捨てる",
    ],
  },
});
