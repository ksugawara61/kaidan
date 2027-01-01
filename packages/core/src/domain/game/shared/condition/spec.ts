import { defineSpec } from "spec-contract";

export const spec = defineSpec("condition", {
  add: {
    given: "鈍足にかかっている",
    when: "倍速をかける",
    yields: ["鈍足が消えて倍速だけになる", "続くターン数は倍速の決まりの数"],
  },
  tick: {
    given: "眠りが残り 1、混乱が残り 3",
    when: "1 ターン進める",
    yields: ["眠りが切れたと分かる", "混乱は残り 2 になる"],
  },
  speed: {
    given: "ふつうの速さの敵",
    when: "倍速・鈍足をかけて速さを求める",
    yields: "倍速なら速い、鈍足なら遅いになる",
  },
});
