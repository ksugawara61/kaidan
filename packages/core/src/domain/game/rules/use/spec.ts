import { defineSpec } from "spec-contract";

export const spec = defineSpec("use", {
  "use.food": {
    given: "お腹が減っていて、パンを持っている",
    when: "パンを使う",
    yields: ["満腹度が戻る", "パンがなくなる", "ターンが進む"],
  },
  "use.potion": {
    given: "体力が減っていて、回復の薬と命の薬を持っている",
    when: "順に飲む",
    yields: ["体力が戻る", "命の薬で最大の体力も伸びる"],
  },
  "use.blast": {
    given: "見えている所に敵が 2 体いて、雷の石板を持っている",
    when: "雷の石板を読む",
    yields: "見えている敵がみなダメージを受ける",
  },
  "use.map": {
    given: "階のほとんどを見ていない",
    when: "地図の石板を読む",
    yields: "階全体を見たことになる",
  },
  "equip.weapon": {
    given: "隣に敵がいる",
    when: "素手と、岩角の剣を装備したときに殴る",
    yields: "岩角の剣は素手より大きなダメージを与える",
  },
  "equip.fixed": {
    given: "盾を装備している",
    when: "その盾を使う・投げる",
    yields: "どちらもできず、盾は装備したままで手番も使わない",
  },
});
