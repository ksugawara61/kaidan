import { defineSpec } from "spec-contract";

export const spec = defineSpec("dungeon", {
  "goal.depth": {
    when: "ダンジョンごとの最下階を見る",
    yields: [
      "岩角の洞は地下 5 階",
      "水苔の岩屋は地下 7 階",
      "霜の坑道は地下 13 階",
      "灰の深淵は地下 25 階",
    ],
  },
  "goal.lair": {
    given: "岩角の洞",
    when: "地下 4 階と 5 階が最下階かを見る",
    yields: "地下 5 階だけが最下階",
  },
  "summary.list": {
    when: "ダンジョンを選ぶ画面の並びを見る",
    yields: [
      "岩角の洞、水苔の岩屋、霜の坑道、灰の深淵の順（浅い順）",
      "岩角の洞と水苔の岩屋は初級、霜の坑道は中級、灰の深淵は上級",
      "級は初級・中級・上級の順に並ぶ",
    ],
  },
});
