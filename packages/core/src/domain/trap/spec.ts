import { defineSpec } from "spec-contract";

export const spec = defineSpec("trap", {
  kinds: {
    when: "地下 1 階と地下 3 階に仕掛けられる罠の種類を求める",
    yields: ["1 階は落とし穴・毒矢・ワープだけ", "3 階ではすべての種類が出る"],
  },
  count: {
    when: "1 階と 9 階の罠の数の上限を求める",
    yields: "深いほど多い",
  },
});
