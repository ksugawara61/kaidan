import { defineSpec } from "spec-contract";

export const spec = defineSpec("staff", {
  "zap.sleep": {
    given:
      "まだ分からない眠りの杖（残り 3 回）を持ち、向いている方向の離れた所に敵がいる",
    when: "杖を振る",
    yields: ["敵が眠る", "残りが 2 回になり、眠りの杖だと分かる"],
  },
  "zap.knock": {
    given: "吹き飛ばしの杖を持ち、隣に敵がいて、その先 3 マスで壁",
    when: "杖を振る",
    yields: "敵は壁の手前まで飛ばされてダメージを受ける",
  },
  "zap.empty": {
    given: "回数の残っていないいかずちの杖を持ち、向いている方向に敵がいる",
    when: "杖を振る",
    yields: ["何も起きず、敵は無傷", "手番は使う"],
  },
});
