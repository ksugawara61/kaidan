import { defineSpec } from "spec-contract";

export const spec = defineSpec("bestiary", {
  view: {
    given: "岩角の獣を 3 回倒し、苔の大蛙はまだ倒していない図鑑",
    when: "討伐図鑑の画面に出す形にする",
    yields: [
      "倒したボスは名前・回数・最大・最小が出る",
      "倒していないボスは「？？？」で、回数は「まだ倒していない」、最大・最小は空",
      "どのボスも、いるダンジョンが出る",
      "倒した種類の数が「1 / 2 種」と出る",
    ],
  },
});
