import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { createRng, type Rng, seedToState } from "./index.ts";
import { spec } from "./spec.ts";

const draw = (rng: ReturnType<typeof createRng>, n: number) =>
  Array.from({ length: n }, () => rng.next());

describe("rng", () => {
  specIt(spec, "same-seed", {
    given: {
      desc: "同じシードの乱数が 2 つある",
      run: () =>
        [createRng(seedToState(42)), createRng(seedToState(42))] as const,
    },
    when: {
      desc: "同じ回数だけ値を引く",
      run: ([a, b]) => [draw(a, 20), draw(b, 20)],
    },
    yields: {
      desc: "同じ並びの値が出る",
      run: ([a, b]: number[][]) => expect(a).toEqual(b),
    },
  });

  specIt(spec, "resume-from-state", {
    given: {
      desc: "途中まで値を引いた乱数がある",
      run: () => {
        const rng = createRng(seedToState(7));
        draw(rng, 5);
        return rng;
      },
    },
    when: {
      desc: "その内部状態から乱数を作り直す",
      run: (rng) => createRng(rng.state()),
    },
    yields: {
      desc: "続きの値が元の乱数と同じになる",
      run: (resumed: Rng, original: Rng) =>
        expect(draw(resumed, 10)).toEqual(draw(original, 10)),
    },
  });

  specIt(spec, "int-range", {
    when: {
      desc: "範囲を指定して整数を引く",
      run: () => {
        const rng = createRng(seedToState(1));
        return Array.from({ length: 500 }, () => rng.int(-2, 3));
      },
    },
    yields: {
      desc: "値が範囲の両端を含む内側に収まる",
      run: (values) => {
        expect(new Set(values)).toEqual(new Set([-2, -1, 0, 1, 2, 3]));
      },
    },
  });
});
