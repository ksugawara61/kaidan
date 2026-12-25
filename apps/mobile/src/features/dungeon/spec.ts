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
  "inventory.selected": {
    given: "剣を装備し、パンを持っている",
    when: "パンを選んで持ち物の画面に出す形にする",
    yields: [
      "見出しに数と上限が出る",
      "名前と装備中かが並ぶ",
      "選んだパンの動詞が出る",
    ],
  },
  "inventory.label": {
    given: "まだ分からない薬と、パンを持っている",
    when: "名前を入力しているところで、それぞれを選ぶ",
    yields: [
      "薬は名前を付けられ、入力欄に今の名前が出る",
      "パンは名前を付けられず、入力欄も出ない",
    ],
  },
  "inventory.gone": {
    given: "選んでいた持ち物を使い切った",
    when: "持ち物の画面に出す形にする",
    yields: "何も選んでいないことになる",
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
