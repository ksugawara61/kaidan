import { defineSpec } from "spec-contract";

export const spec = defineSpec("dungeon-warning", {
  "telegraph.soon": {
    given: "ボスが突進を予告していて、次の手番で放つ",
    when: "赤く塗る床を決める",
    yields: ["予告のマスがそのまま並ぶ", "次の手番で放つので濃く塗る"],
  },
  "telegraph.later": {
    given: "ボスが火の息を溜めていて、放つのは 2 手後",
    when: "赤く塗る床を決める",
    yields: "薄く塗る",
  },
  "telegraph.none": {
    given: "ボスが予告していない",
    when: "赤く塗る床を決める",
    yields: "何も塗らない",
  },
});
