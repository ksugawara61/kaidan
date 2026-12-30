import { defineSpec } from "spec-contract";

export const spec = defineSpec("keeper", {
  corner: {
    given: "部屋の隅の 1 つだけが出入り口の隣にない",
    when: "店主の立つ所を選ぶ",
    yields: "出入り口の隣にない隅に立つ",
  },
  doors: {
    given: "部屋の 4 つの隅がすべて出入り口の隣にある",
    when: "店主の立つ所を選ぶ",
    yields: "隅から 1 マス内側に立ち、1 マス幅の出入り口をふさがない",
  },
});
