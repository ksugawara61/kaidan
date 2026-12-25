import { defineSpec } from "spec-contract";

export const spec = defineSpec("throw", {
  "throw.hit": {
    given: "向いている方向の離れた所に敵がいる",
    when: "パンを投げる",
    yields: ["敵がダメージを受ける", "パンはなくなる"],
  },
  "throw.miss": {
    given: "向いている方向に敵がおらず、先に壁がある",
    when: "パンを投げる",
    yields: "パンが壁の手前に落ちる",
  },
  "shoot.arrow": {
    given: "矢の束を持ち、向いている方向に敵がいる",
    when: "矢を使う",
    yields: ["敵がダメージを受ける", "束が 1 本減る"],
  },
});
