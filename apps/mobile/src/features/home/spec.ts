import { defineSpec } from "spec-contract";

export const spec = defineSpec("home", {
  records: {
    given: "倒れた冒険と踏破した冒険の記録がある",
    when: "記録の一覧に出す形にする",
    yields: [
      "倒れた冒険は階と倒した相手が出る",
      "踏破した冒険は踏破と出る",
      "行と同じ並びでシードが並ぶ",
    ],
  },
  "result.dead": {
    given: "地下 7 階でオークに倒れ、何も持っていなかった",
    when: "結果の画面に出す形にする",
    yields: ["見出しは「力尽きた」", "階・倒れた理由・持ち物が並ぶ"],
  },
  "result.cleared": {
    given: "地下 25 階を踏破した",
    when: "結果の画面に出す形にする",
    yields: ["見出しは「踏破！」で、倒れた理由は出ない"],
  },
});
