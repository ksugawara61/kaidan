import { defineSpec } from "spec-contract";

export const spec = defineSpec("gear", {
  "start.carry": {
    given: "岩角の剣と岩角の盾を持ち込む",
    when: "冒険を始める",
    yields: [
      "2 つとも持ち物にあり、装備していて、+0 で強さが分かっている",
      "攻撃と防御が 4 ずつ上がる",
      "持ち込まないときと同じマップで始まる",
    ],
  },
  "start.misfit": {
    given: "武器の枠に盾を入れた持ち込み",
    when: "冒険を始める",
    yields: "合わない枠の装備は持ち込まない",
  },
  "effect.breaker": {
    given: "大技を外して隙のできたボスの隣にいる",
    when: "岩角の剣と、同じ強さの剣で 1 回ずつ殴る",
    yields: "岩角の剣は 1.5 倍の痛手を与える",
  },
  "effect.fire": {
    given: "灰竜の剣を装備して、体力の多い敵の隣にいる",
    when: "敵を殴る",
    yields: ["殴った痛手のあとに、炎で 2 の痛手が続く", "炎のことをログに出す"],
  },
  "effect.guard": {
    given: "岩角の獣が突進の構えで、プレイヤーが道すじに残っている",
    when: "岩角の盾ありとなしで、突進を受ける",
    yields: [
      "盾があると痛手は半分（切り上げ）",
      "灰竜の盾は突進を弱めない（火の息のための盾）",
    ],
  },
  "shop.refuse": {
    given: "店の風呂敷の上で、工房の剣を持っている",
    when: "工房の剣を置く",
    yields: "売り物にならず、店主は買い取らない",
  },
});
