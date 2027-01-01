import { defineSpec } from "spec-contract";

export const spec = defineSpec("wear", {
  "wear.count": {
    given: "強さ 4 の岩角の剣で、15 回使うと 1 下がる",
    when: "14 回使い、もう 1 回使う",
    yields: [
      "14 回では強さは下がらず、使った回数がたまる",
      "15 回目で強さが 1 下がり、数え直す",
    ],
  },
  "wear.floor": {
    given: "強さ 7 の灰竜の剣",
    when: "何度も使って傷める",
    yields: "強さは元の半分（-3）で止まり、それ以上は数えない",
  },
  rust: {
    given: "強さ 4 の岩角の剣が 1 傷んでいる",
    when: "錆びる",
    yields: "一気に 2 段下がるが、元の半分より下には下がらない",
  },
  sharpen: {
    given: "強さが 2 下がり、使った回数もたまった岩角の剣",
    when: "研ぐ",
    yields: ["強さが元に戻り、回数も数え直す", "傷んでいないことになる"],
  },
});
