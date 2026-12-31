import { defineSpec } from "spec-contract";

export const spec = defineSpec("gather", {
  "scatter.floor": {
    when: "たくさんのシードで道中の階を作る",
    yields: [
      "床に獣の骨か鉄くずが落ちている階がある",
      "階段・道具・お金・罠・開始地点と同じマスには置かない",
      "店の部屋には置かない",
    ],
  },
  "scatter.same-world": {
    when: "同じシードで 2 回始める",
    yields: "素材の置き場所も同じになる",
  },
  "scatter.lair": {
    given: "岩角の洞の地下 4 階で階段の上にいる",
    when: "最下階に降りる",
    yields: "ボスの大部屋には素材が落ちていない",
  },
  pickup: {
    given: "獣の骨の隣にいる",
    when: "骨の上に歩く",
    yields: [
      "獣の骨が 1 つ増え、床の骨はなくなる",
      "持ち物は増えない",
      "拾ったことがログに出る",
    ],
  },
});
