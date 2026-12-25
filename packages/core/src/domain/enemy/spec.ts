import { defineSpec } from "spec-contract";

export const spec = defineSpec("enemy", {
  "depth.first": {
    when: "地下 1 階の敵の能力を見る",
    yields: "元の能力と経験値のまま",
  },
  "depth.deeper": {
    when: "深い階の敵の能力を見る",
    yields: ["体力・攻撃力・防御力が伸びる", "倒したときの経験値も増える"],
  },
  "depth.count": {
    when: "階ごとの 1 部屋の敵の数の上限を見る",
    yields: ["2 階ごとに 1 体増える", "3 体で止まる"],
  },
});
