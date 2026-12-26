import { defineSpec } from "spec-contract";

export const spec = defineSpec("collide", {
  land: {
    given: "地面の少し上を落ちている",
    when: "1 フレーム動かす",
    yields: ["地面の上に乗って止まる", "着地した印が付く"],
  },
  wall: {
    given: "壁に向かって走っている",
    when: "壁に届くまで動かす",
    yields: "壁の手前で横の速さが 0 になる",
  },
  ceiling: {
    given: "天井の下で跳び上がっている",
    when: "天井に届くまで動かす",
    yields: "頭を天井に付けて上向きの速さが 0 になる",
  },
  "ledge.ahead": {
    given: "足場の端に立っている",
    when: "向いている先の足元を調べる",
    yields: ["端の外を向いていると足場がない", "内側を向いていると足場がある"],
  },
});
