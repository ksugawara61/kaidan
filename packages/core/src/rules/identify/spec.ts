import { defineSpec } from "spec-contract";

export const spec = defineSpec("identify", {
  "use.unknown": {
    given: "まだ分からない回復の薬を持っている",
    when: "飲む",
    yields: ["記録には見た目の名前で出る", "回復の薬だと分かる"],
  },
  "tablet.identify": {
    given: "まだ分からない回復の薬と鑑定の石板を持っている",
    when: "石板を読む",
    yields: "薬が回復の薬だと分かる",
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
