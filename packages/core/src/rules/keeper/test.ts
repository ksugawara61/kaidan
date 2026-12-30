import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { fixture } from "../../rules/turn/fixture.ts";
import { keeperSpot } from "./keeper.ts";
import { spec } from "./spec.ts";

/** 部屋は (2, 1) から 3 × 3 マス */
const ROOM = { x: 2, y: 1, w: 3, h: 3 };

describe("keeper", () => {
  specIt(spec, "corner", {
    given: {
      desc: "部屋の隅の 1 つだけが出入り口の隣にない",
      // 右下の隅 (4, 3) の横だけ壁
      run: () =>
        fixture(["#######", "@.....#", "##...##", "#....##", "#######"]).map,
    },
    when: {
      desc: "店主の立つ所を選ぶ",
      run: (map) => keeperSpot(map, ROOM),
    },
    yields: {
      desc: "出入り口の隣にない隅に立つ",
      run: (pos) => expect(pos).toEqual({ x: 4, y: 3 }),
    },
  });

  specIt(spec, "doors", {
    given: {
      desc: "部屋の 4 つの隅がすべて出入り口の隣にある",
      run: () =>
        fixture(["#######", "@......", "##...##", "#......", "#######"]).map,
    },
    when: {
      desc: "店主の立つ所を選ぶ",
      run: (map) => keeperSpot(map, ROOM),
    },
    yields: {
      desc: "隅から 1 マス内側に立ち、1 マス幅の出入り口をふさがない",
      run: (pos) => expect(pos).toEqual({ x: 3, y: 2 }),
    },
  });
});
