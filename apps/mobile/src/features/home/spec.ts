import { defineSpec } from "spec-contract";

export const spec = defineSpec("home", {
  records: {
    given: "倒れた冒険と踏破した冒険の記録がある",
    when: "記録の一覧に出す形にする",
    yields: [
      "倒れた冒険は職業・階・倒した相手が出る（職業のない古い記録は剣士）",
      "踏破した冒険は職業と踏破が出る",
      "行と同じ並びでシードが並ぶ",
    ],
  },
  jobs: {
    given: "剣士と魔法使い",
    when: "職業を選ぶ画面に出す形にする",
    yields: [
      "職業と名前が同じ並びで並ぶ",
      "技のある職業は説明の次の行に技が並ぶ",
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
