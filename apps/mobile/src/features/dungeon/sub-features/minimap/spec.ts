import { defineSpec } from "spec-contract";

export const spec = defineSpec("dungeon-minimap", {
  "minimap.areas": {
    given: "部屋を探索し終え、そこから延びる通路を途中まで見ている",
    when: "ミニマップに描く床を決める",
    yields: [
      "部屋は 1 つの四角にまとまる",
      "通路は見たところまでだけ描き、壁と探索していないマスは描かない",
    ],
  },
  "minimap.marks": {
    given:
      "探索済みのマスに階段と道具、まだ見ていないマスにお金があり、見えている敵と見えていない敵がいる",
    when: "ミニマップに描く印を決める",
    yields: [
      "階段・探索済みのマスの道具・見えている敵・自分の印が、この順に並ぶ",
      "まだ見ていないマスのお金と、見えていない敵の印はない",
    ],
  },
});
