import { defineSpec } from "spec-contract";

export const spec = defineSpec("dungeon-terrain", {
  "scene.tiles": {
    given: "マップの一部だけを探索済みで、その一部が見えている",
    when: "3D に並べるマスを決める",
    yields: ["探索済みのマスだけが並ぶ", "今見えているマスだけが明るい"],
  },
  "terrain.variation": {
    given: "床が横に 3 マス並んでいる",
    when: "3D に並べるマスの向きと明るさを 2 回決める",
    yields:
      "同じマスは毎回同じ向き（0〜3）と明るさ（1 ± 0.06）になり、マスによって向きが違う",
  },
  "terrain.look": {
    when: "ダンジョンごとの床と壁の色合いを見る",
    yields: [
      "岩角の洞と灰の深淵は同じ石の色",
      "水苔の岩屋は緑に、霜の坑道は青白く寄り、明るさは石と同じくらい",
    ],
  },
});
