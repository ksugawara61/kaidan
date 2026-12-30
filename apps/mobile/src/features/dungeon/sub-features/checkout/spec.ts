import { defineSpec } from "spec-contract";

export const spec = defineSpec("dungeon-checkout", {
  none: {
    given: "店主が確かめていない",
    when: "確認の窓の形を決める",
    yields: "窓を出さない",
  },
  pay: {
    given: "払っていない物が 50 ゴールドで、お金が足りる",
    when: "確認の窓の形を決める",
    yields: "代金を言い、「払う」「払わずに出る」を押せる",
  },
  short: {
    given: "払っていない物が 50 ゴールドで、お金が足りない",
    when: "確認の窓の形を決める",
    yields: "足りないと言い、「払う」は押せない",
  },
  sell: {
    given: "売りに出した物の買い取り値が 25 ゴールドで、払う物はない",
    when: "確認の窓の形を決める",
    yields: "買い取り値を言い、ボタンは「売る」「売らずに出る」になる",
  },
});
