import { defineSpec } from "spec-contract";

export const spec = defineSpec("map", {
  "same-seed": {
    when: "同じシードで 2 回マップを作る",
    yields: "同じマップになる",
  },
  connected: {
    given: "さまざまなシードでマップを作った",
    when: "開始地点から歩けるマスをたどる",
    yields: ["階段にたどり着ける", "すべての床につながっている"],
  },
  "corridor-width": {
    given: "さまざまなシードでマップを作った",
    when: "部屋の外の床を 2×2 ずつ見る",
    yields:
      "どこも 2×2 の床にならない（通路は 1 マス幅で、部屋の壁沿いにもくっつかない）",
  },
  "corridor-forced": {
    given: "床が 2×2 にならずには通れない場所がある",
    when: "通路の経路を探す",
    yields: "2×2 になっても、つなぐことを優先する",
  },
  "rooms-in-bounds": {
    when: "マップを作る",
    yields: "どの部屋も外周の壁より内側にある",
  },
  arena: {
    when: "最下階のマップを作る",
    yields: [
      "床は 16 × 10 の部屋 1 つだけで、階段はない",
      "プレイヤーは部屋の左の端、ボスの 2 × 2 は部屋の右の奥に収まる",
    ],
  },
});
