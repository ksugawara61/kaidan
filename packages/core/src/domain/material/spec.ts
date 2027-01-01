import { defineSpec } from "spec-contract";

export const spec = defineSpec("material", {
  halve: {
    given: "岩角 3 つと獣の骨 1 つ",
    when: "倒れたときに持ち帰れる分にする",
    yields: "岩角 1 つだけになる（半分を切り捨て、0 は省く）",
  },
  format: {
    given: "獣の骨 1 つと岩角 2 つ",
    when: "文にする",
    yields: "決まった順（岩角が先）で「岩角 ×2、獣の骨 ×1」になる",
  },
});
