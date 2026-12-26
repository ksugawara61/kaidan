import { defineSpec } from "spec-contract";

export const spec = defineSpec("room", {
  plan: {
    given: "部屋が 4 つある",
    when: "地下 1 階と地下 5 階でモンスターハウスを何度か決める",
    yields: [
      "浅い階には作らない",
      "深い階ではときどき作り、開始の部屋は選ばない",
    ],
  },
  enter: {
    given: "モンスターハウスの入り口の手前にいて、中に眠った敵がいる",
    when: "部屋に入る",
    yields: [
      "中の敵が目を覚ます",
      "モンスターハウスだと記録に出て、二度は起きない",
    ],
  },
});
