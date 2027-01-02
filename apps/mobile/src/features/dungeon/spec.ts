import { defineSpec } from "spec-contract";

export const spec = defineSpec("dungeon", {
  "hud.level": {
    given: "レベルが上がって経験値がたまっている",
    when: "HUD に出す数値を取り出す",
    yields: [
      "レベルと、今の経験値・次のレベルに要る経験値が並ぶ",
      "攻撃力と防御力が並ぶ",
      "今の階と目標の階が並ぶ",
      "最下階でなければ、ボスの体力のバーは出さない（最大が 0）",
    ],
  },
  "hud.boss": {
    given: "最下階でボスの体力が減っている",
    when: "HUD に出す数値を取り出す",
    yields: "ボスの体力と最大の体力、怒っているか、壊した部位が並ぶ",
  },
  "hud.wear": {
    given: "剣が下がりきり、鉄の盾は半分より少し傷んでいる",
    when: "HUD に出す数値を取り出す",
    yields: [
      "攻の印は空で赤く、下がりきったことが分かる",
      "防の印は残りの割合で、黄色になる",
    ],
  },
  "log.recent": {
    given: "ログが 5 行たまり、混乱している",
    when: "盤面に重ねるログを取り出す",
    yields: ["直近の 3 行だけが古い順に並ぶ", "状態異常の名前が並ぶ"],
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
