import { defineSpec } from "spec-contract";

export const spec = defineSpec("item", {
  "pickup.walk": {
    given: "隣の床に道具が落ちている",
    when: "その床へ歩く",
    yields: ["道具が持ち物に入る", "拾ったことがログに出る"],
  },
  "pickup.full": {
    given: "持ち物がいっぱいで、隣の床に道具が落ちている",
    when: "その床へ歩く",
    yields: "拾わずに乗るだけになる",
  },
  "pickup.arrows": {
    given: "矢の束を持っていて、隣の床に矢の束が落ちている",
    when: "その床へ歩く",
    yields: "持っている束に本数がまとまる",
  },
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
    given: "岩角の剣を持ち、隣に敵がいる",
    when: "岩角の剣を装備してから殴る",
    yields: ["装備したことがログに出る", "素手より大きなダメージを与える"],
  },
  "equip.toggle": {
    given: "盾を装備している",
    when: "その盾を使う",
    yields: "盾を外す",
  },

  "drop.floor": {
    given: "装備している盾がある",
    when: "盾を足元に置く",
    yields: ["盾が床に落ちる", "装備も外れる"],
  },
  "drop.occupied": {
    given: "足元にもう道具が落ちている",
    when: "持ち物を置く",
    yields: "置けず、ターンも進まない",
  },
});
