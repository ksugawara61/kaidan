import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { formatMaterials, halveMaterials } from "./index.ts";
import { spec } from "./spec.ts";

describe("material", () => {
  specIt(spec, "halve", {
    given: {
      desc: "岩角 3 つと獣の骨 1 つ",
      run: () => ({ "rock-horn": 3, bone: 1 }),
    },
    when: { desc: "倒れたときに持ち帰れる分にする", run: halveMaterials },
    yields: {
      desc: "岩角 1 つだけになる（半分を切り捨て、0 は省く）",
      run: (half) => expect(half).toEqual({ "rock-horn": 1 }),
    },
  });

  specIt(spec, "format", {
    given: {
      desc: "獣の骨 1 つと岩角 2 つ",
      run: () => ({ bone: 1, "rock-horn": 2 }),
    },
    when: { desc: "文にする", run: formatMaterials },
    yields: {
      desc: "決まった順（岩角が先）で「岩角 ×2、獣の骨 ×1」になる",
      run: (text) => expect(text).toBe("岩角 ×2、獣の骨 ×1"),
    },
  });
});
