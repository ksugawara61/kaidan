import { defineSpec } from "spec-contract";

export const spec = defineSpec("dungeon", {
  "hud.level": {
    given: "レベルが上がって経験値がたまっている",
    when: "HUD に出す数値を取り出す",
    yields: [
      "レベルと、今の経験値・次のレベルに要る経験値が並ぶ",
      "攻撃力と防御力が並ぶ",
      "今の階と目標の階が並ぶ",
    ],
  },
  "swipe.direction": {
    when: "縦・横・斜めにスワイプする",
    yields: "いちばん近い 8 方向のどれかに 1 マス進む操作になる",
  },
  "swipe.short": {
    when: "ごく短くスワイプする",
    yields: "移動の操作にならない",
  },
});
