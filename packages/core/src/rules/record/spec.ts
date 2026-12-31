import { defineSpec } from "spec-contract";

export const spec = defineSpec("record", {
  dead: {
    given: "地下 3 階で、体力 1 のときにネズミの隣にいる",
    when: "待ってネズミに倒され、記録にする",
    yields: [
      "倒れた階・ターン・レベル・シードが残る",
      "倒した敵の名前が倒れた理由になる",
      "持っていた物の名前が残る",
    ],
  },
  starve: {
    given: "満腹度が 0 で体力が 1",
    when: "待って力尽き、記録にする",
    yields: "倒れた理由は空腹",
  },
  playing: {
    given: "まだ遊んでいる途中",
    when: "記録にする",
    yields: "記録はできない",
  },
  "haul.dead": {
    given: "岩角 3 つと獣の骨 2 つを集めて、体力 1 でネズミの隣にいる",
    when: "倒されて記録にする",
    yields: "持ち帰る素材は半分（岩角 1 つ・獣の骨 1 つ）",
  },
  "haul.cleared": {
    given: "岩角 3 つを集めてボスを討ち取った",
    when: "記録にする",
    yields: "集めた素材をすべて持ち帰る",
  },
});
