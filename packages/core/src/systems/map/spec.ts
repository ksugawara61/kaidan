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
  "rooms-in-bounds": {
    when: "マップを作る",
    yields: "どの部屋も外周の壁より内側にある",
  },
});
