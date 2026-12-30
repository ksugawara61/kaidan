import { defineSpec } from "spec-contract";

export const spec = defineSpec("job", {
  "skills.by-level": {
    given: "魔法使い",
    when: "レベルごとに覚えている技を見る",
    yields: [
      "Lv 1 は火の玉だけ",
      "Lv 8 で火の玉・吹き飛ばし・眠り・雷の 4 つになる",
      "ちょうど覚えたレベルでだけ、覚えた技として出る",
    ],
  },
  "skills.none": {
    given: "剣士",
    when: "Lv 20 で覚えている技を見る",
    yields: "技はない",
  },
  "summary.list": {
    when: "職業を選ぶ画面の並びを見る",
    yields: [
      "剣士・戦士・魔法使い・僧侶の順",
      "覚える技を覚えるレベルと一緒に出す",
    ],
  },
  "power.level": {
    when: "火の玉の強さをレベルごとに見る",
    yields: "レベルが 1 上がるごとに 3 強くなる",
  },
  "cost.ratio": {
    when: "渾身の一撃と火の玉で払う量を、最大体力 24 と 60 で見る",
    yields: [
      "渾身の一撃は最大体力の 15%（切り上げ）で、体力が増えると重くなる",
      "火の玉は満腹度 4 のまま変わらない",
    ],
  },
});
