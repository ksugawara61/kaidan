import { defineSpec } from "spec-contract";

export const spec = defineSpec("player", {
  run: {
    given: "地面に立っている",
    when: "右を押し続ける",
    yields: ["右へ進み、速さは上限で止まる", "右を向く"],
  },
  "jump.high": {
    given: "地面に立っている",
    when: "跳ぶを押し続ける",
    yields: "3 マスより高く跳び、地面に戻る",
  },
  "jump.short": {
    given: "地面に立っている",
    when: "跳ぶをすぐ離す",
    yields: "押し続けたときより低く跳ぶ",
  },
  "jump.coyote": {
    given: "崖から歩いて落ちた直後",
    when: "跳ぶを押す",
    yields: "空中でも跳べる",
  },
  "jump.buffer": {
    given: "着地の少し前",
    when: "跳ぶを押す",
    yields: "着地したときに跳ぶ",
  },
  slash: {
    given: "右を向いて立っている",
    when: "攻撃を押す",
    yields: [
      "振っている途中だけ右に刀の当たりが出る",
      "押し続けても 1 回しか振らない",
    ],
  },
  throw: {
    given: "左を向いて立っている",
    when: "投げるを押す",
    yields: ["左へ飛ぶ手裏剣を出す", "間を空けないと次は投げられない"],
  },
  "throw.limit": {
    given: "手裏剣が上限の数だけ飛んでいる",
    when: "投げるを押す",
    yields: "手裏剣は出ない",
  },
});
