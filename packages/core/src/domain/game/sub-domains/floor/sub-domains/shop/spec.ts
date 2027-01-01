import { defineSpec } from "spec-contract";

export const spec = defineSpec("shop-price", {
  price: {
    given: "パン・回復の薬・矢 10 本・強さ +2 の剣がある",
    when: "値段と売り値を調べる",
    yields: ["矢は本数に、武器は強さに応じて高くなる", "売り値は値段の半分"],
  },
});
