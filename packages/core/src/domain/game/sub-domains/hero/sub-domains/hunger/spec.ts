import { defineSpec } from "spec-contract";

export const spec = defineSpec("hunger", {
  digest: {
    when: "ターンが進む",
    yields: ["10 ターンごとに満腹度が 1 減る", "減ってきたらログを出す"],
  },
  eat: {
    when: "満腹度が最大に近いときに大きく食べる",
    yields: "最大で止まる",
  },
  starve: {
    given: "満腹度が 0",
    when: "何ターンか過ごす",
    yields: [
      "毎ターン体力が 1 減り、自然には回復しない",
      "空腹のまま体力が尽きると力尽きる",
    ],
  },
});
