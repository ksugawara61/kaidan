import { defineSpec } from "spec-contract";

export const spec = defineSpec("fov", {
  "open-room": {
    given: "壁に囲まれた広い部屋の中央にいる",
    when: "視界を計算する",
    yields: ["半径の内側の床が見える", "部屋を囲む壁が見える"],
  },
  "behind-wall": {
    given: "目の前に柱がある",
    when: "視界を計算する",
    yields: "柱の真後ろのマスは見えない",
  },
  radius: {
    given: "半径より広い部屋にいる",
    when: "視界を計算する",
    yields: "半径より遠いマスは見えない",
  },
});
