import { defineSpec } from "spec-contract";

export const spec = defineSpec("level", {
  "xp.below": {
    given: "Lv 1 で経験値が 0",
    when: "次のレベルに足りない経験値を得る",
    yields: ["レベルは変わらない", "経験値がたまる"],
  },
  "xp.level-up": {
    given: "Lv 1 で次のレベルまであと少し",
    when: "足りる以上の経験値を得る",
    yields: [
      "レベルが 1 上がる",
      "余った経験値は次のレベルに持ち越す",
      "最大 HP・HP・攻撃力が伸びる",
    ],
  },
  "xp.multi": {
    given: "Lv 1 で経験値が 0",
    when: "2 レベル分以上の経験値を一度に得る",
    yields: ["2 レベル上がる", "防御力は偶数レベルで伸びる"],
  },
  "xp.growth": {
    given: "Lv 1 の魔法使い（攻撃は 2 レベルごと、最大 HP は 3 ずつ伸びる）",
    when: "2 レベル分の経験値を一度に得る",
    yields: "攻撃力は Lv 2 でだけ伸び、最大 HP は 6 伸びる",
  },
  "xp.table": {
    when: "次のレベルに要る経験値を見る",
    yields: "レベルが上がるほど多く要る",
  },
});
