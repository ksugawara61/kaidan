import { defineSpec } from "spec-contract";

export const spec = defineSpec("bot", {
  attack: {
    given: "斜め隣に敵がいる",
    when: "ボットが手を選ぶ",
    yields: "敵の方向へ動いて殴る",
  },
  descend: {
    given: "階段の上にいる",
    when: "ボットが手を選ぶ",
    yields: "階段を降りる",
  },
  "to-stairs": {
    given: "壁の向こうに階段が見えている",
    when: "ボットが手を選ぶ",
    yields: "壁を回り込む最短経路の 1 歩目へ動く",
  },
  explore: {
    given: "階段がまだ見えておらず、まだ見ていない所がある",
    when: "ボットが手を選ぶ",
    yields: "まだ見ていない所へ向かう",
  },
});
