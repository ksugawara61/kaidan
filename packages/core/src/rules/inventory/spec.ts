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
