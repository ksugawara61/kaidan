import { defineSpec } from "spec-contract";

export const spec = defineSpec("rng", {
  "same-seed": {
    given: "同じシードの乱数が 2 つある",
    when: "同じ回数だけ値を引く",
    yields: "同じ並びの値が出る",
  },
  "resume-from-state": {
    given: "途中まで値を引いた乱数がある",
    when: "その内部状態から乱数を作り直す",
    yields: "続きの値が元の乱数と同じになる",
  },
  "int-range": {
    when: "範囲を指定して整数を引く",
    yields: "値が範囲の両端を含む内側に収まる",
  },
});
