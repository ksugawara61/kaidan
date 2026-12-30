import { defineSpec } from "spec-contract";

export const spec = defineSpec("identify", {
  "use.unknown": {
    given: "まだ分からない回復の薬を持っている",
    when: "飲む",
    yields: ["記録には見た目の名前で出る", "回復の薬だと分かる"],
  },
  "equip.cursed": {
    given: "呪われた剣を持っている",
    when: "装備してから外そうとし、置こうとし、投げようとする",
    yields: [
      "装備すると +値が分かり、呪われていると記録に出る",
      "外せず、置けず、投げられない",
    ],
  },
  "priest.curse": {
    given: "僧侶が、+値の分からない呪われた剣を持っている",
    when: "持ち物の名前を見てから、装備して外す",
    yields: [
      "装備する前から呪われていると分かる（+値は分からない）",
      "呪われていても外せる",
    ],
  },
  "tablet.identify": {
    given: "+値の分からない剣と識別の石板を持っている",
    when: "石板を読む",
    yields: "剣の +値が分かる",
  },
  "tablet.purify": {
    given: "呪われた剣を装備し、お祓いの石板を持っている",
    when: "石板を読んでから剣を外す",
    yields: "呪いが解けて外せる",
  },
  "bad.effects": {
    given: "毒の薬と空腹の石板を持っている",
    when: "どちらも使う",
    yields: ["毒で体力が 5・攻撃が 1 減る", "満腹度が 40 減る"],
  },
  label: {
    given: "まだ分からない薬を持っている",
    when: "名前を付ける",
    yields: ["その種類に名前が付く", "ターンは進まない"],
  },
});
