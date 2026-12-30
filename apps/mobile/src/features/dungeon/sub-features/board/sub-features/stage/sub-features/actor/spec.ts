import { defineSpec } from "spec-contract";

export const spec = defineSpec("dungeon-actor", {
  "place.boss": {
    given: "左上が (4, 2) のボスと、(4, 2) のネズミ",
    when: "板を立てる位置と大きさを決める",
    yields: [
      "ボスは 2 × 2 の真ん中の (4.5, 2.5) に 2 倍で立てる",
      "ネズミはそのマスに等倍で立てる",
    ],
  },
  "seen.boss": {
    given: "左上が (4, 2) のボスで、右下の (5, 3) だけが見えている",
    when: "見えているかを決める",
    yields: "見えている（ふつうの敵なら左上のマスで見るので見えない）",
  },
});
