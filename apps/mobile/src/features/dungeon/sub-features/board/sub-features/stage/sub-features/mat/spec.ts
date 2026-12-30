import { defineSpec } from "spec-contract";

export const spec = defineSpec("dungeon-mat", {
  "mat.none": {
    given: "店がないか、風呂敷のマスをまだどれも見ていない",
    when: "風呂敷を敷く所を決める",
    yields: "敷かない",
  },
  "mat.place": {
    given:
      "左上が (2, 1) の 3 × 3 の風呂敷があり、右下の 1 マスだけが見えている",
    when: "風呂敷を敷く所を決める",
    yields: "真ん中のマス (3, 2) を中心に一辺 3 で敷き、明るくする",
  },
});
