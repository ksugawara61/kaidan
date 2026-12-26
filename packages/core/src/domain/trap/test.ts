import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { spec } from "./spec.ts";
import { TRAP_DEFS, trapKindsAt, trapsPerFloorAt } from "./traps.ts";

describe("trap", () => {
  specIt(spec, "kinds", {
    when: {
      desc: "地下 1 階と地下 3 階に仕掛けられる罠の種類を求める",
      run: () => [trapKindsAt(1), trapKindsAt(3)],
    },
    yields: [
      {
        desc: "1 階は落とし穴・毒矢・ワープだけ",
        run: ([first]) => expect(first).toEqual(["pit", "poison", "warp"]),
      },
      {
        desc: "3 階ではすべての種類が出る",
        run: ([, third]) =>
          expect(third).toHaveLength(Object.keys(TRAP_DEFS).length),
      },
    ],
  });

  specIt(spec, "count", {
    when: {
      desc: "1 階と 9 階の罠の数の上限を求める",
      run: () => [trapsPerFloorAt(1), trapsPerFloorAt(9)],
    },
    yields: {
      desc: "深いほど多い",
      run: ([shallow, deep]) => expect(deep ?? 0).toBeGreaterThan(shallow ?? 0),
    },
  });
});
