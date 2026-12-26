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
  "vision.room": {
    given: "部屋とそこから延びる通路があり、部屋の隅にいる",
    when: "見えるマスを求める",
    yields: "部屋全体と周りの壁が見え、通路の先は見えない",
  },
  "vision.corridor": {
    given: "通路の途中にいる",
    when: "見えるマスを求める",
    yields: "周り 1 マスだけが見える",
  },
});
