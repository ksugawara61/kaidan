import { defineSpec } from "spec-contract";

export const spec = defineSpec("inventory", {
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
  "drop.gear": {
    given: "盾を装備している",
    when: "盾を足元に置こうとする",
    yields: [
      "装備は持ち物にないので置けず、手番も使わない",
      "盾は装備したまま",
    ],
  },
  "drop.occupied": {
    given: "足元にもう道具が落ちている",
    when: "持ち物を置く",
    yields: "置けず、ターンも進まない",
  },
  "sort.kinds": {
    given: "拾った順に、矢・パン・回復の薬・パン・砥石を持っている",
    when: "並べ替える",
    yields: [
      "食べ物・薬・矢・砥石の順にまとまり、同じ物は隣に並ぶ",
      "手番を使わない",
    ],
  },
  "sort.unknown": {
    given: "まだ分からない薬を 2 種類と、分かっている薬を持っている",
    when: "並べ替える",
    yields: [
      "分かっている薬が先で、分からない薬は見た目の名前の順に並ぶ",
      "分からない薬の順は、本当の種類を入れ替えても変わらない",
    ],
  },
  "sort.pickup-after": {
    given: "並べ替えたあと",
    when: "道具を拾う",
    yields: "拾った物は持ち物の最後に付く",
  },
});
