import { defineSpec } from "spec-contract";

export const spec = defineSpec("enemy", {
  ledge: {
    given: "化け狸が足場の上を歩いている",
    when: "しばらく進める",
    yields: ["足場から落ちない", "崖の手前で向きを変える"],
  },
  wall: {
    given: "化け狸が壁に向かって歩いている",
    when: "しばらく進める",
    yields: "壁で向きを変える",
  },
  defeated: {
    given: "倒れた化け狸",
    when: "1 フレーム進める",
    yields: "歩かず、消えるまでの残りだけが減る",
  },
});
