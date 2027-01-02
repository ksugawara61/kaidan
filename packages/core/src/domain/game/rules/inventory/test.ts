import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import type { GameState } from "#game/types.ts";
import { fixture, testItem, advance } from "../turn/fixture.ts";
import { spec } from "./spec.ts";

const right = { type: "move", dir: "right" } as const;

describe("inventory", () => {
  specIt(spec, "pickup.walk", {
    given: {
      desc: "隣の床に道具が落ちている",
      run: () => fixture(["#####", "#@!.#", "#####"]),
    },
    when: { desc: "その床へ歩く", run: (s) => advance(s, right) },
    yields: [
      {
        desc: "道具が持ち物に入る",
        run: (next) => {
          expect(next.bag.inventory.map((i) => i.kind)).toEqual(["bread"]);
          expect(next.floor.items).toEqual([]);
        },
      },
      {
        desc: "拾ったことがログに出る",
        run: (next) => expect(next.log).toContain("パンを拾った。"),
      },
    ],
  });

  specIt(spec, "pickup.full", {
    given: {
      desc: "持ち物がいっぱいで、隣の床に道具が落ちている",
      run: () =>
        fixture(["#####", "#@!.#", "#####"], {
          inventory: Array.from({ length: 20 }, (_, i) =>
            testItem("dagger", { id: i }),
          ),
        }),
    },
    when: { desc: "その床へ歩く", run: (s) => advance(s, right) },
    yields: {
      desc: "拾わずに乗るだけになる",
      run: (next: GameState) => {
        expect(next.floor.items).toHaveLength(1);
        expect(next.bag.inventory).toHaveLength(20);
      },
    },
  });

  specIt(spec, "pickup.arrows", {
    given: {
      desc: "矢の束を持っていて、隣の床に矢の束が落ちている",
      run: () => {
        const s = fixture(["#####", "#@..#", "#####"], {
          inventory: [testItem("arrow", { id: 1, count: 3 })],
        });
        return {
          ...s,
          floor: {
            ...s.floor,
            items: [
              { pos: { x: 2, y: 1 }, item: testItem("arrow", { count: 5 }) },
            ],
          },
        };
      },
    },
    when: { desc: "その床へ歩く", run: (s) => advance(s, right) },
    yields: {
      desc: "持っている束に本数がまとまる",
      run: (next: GameState) =>
        expect(next.bag.inventory).toEqual([
          testItem("arrow", { id: 1, count: 8 }),
        ]),
    },
  });

  specIt(spec, "drop.gear", {
    given: {
      desc: "盾を装備している",
      run: () =>
        fixture(["###", "#@#", "###"], {
          equipment: { shield: testItem("wood-shield") },
        }),
    },
    when: {
      desc: "盾を足元に置こうとする",
      run: (s) => ({
        before: s,
        after: advance(s, { type: "drop", item: 100 }),
      }),
    },
    yields: [
      {
        desc: "装備は持ち物にないので置けず、手番も使わない",
        run: ({ before, after }) => {
          expect(after.floor.items).toEqual([]);
          expect(after.turn).toBe(before.turn);
        },
      },
      {
        desc: "盾は装備したまま",
        run: ({ before, after }) =>
          expect(after.bag.equipment).toEqual(before.bag.equipment),
      },
    ],
  });

  specIt(spec, "drop.occupied", {
    given: {
      desc: "足元にもう道具が落ちている",
      run: () => {
        const s = fixture(["###", "#@#", "###"], {
          inventory: [testItem("dagger", { id: 1 })],
        });
        return {
          ...s,
          floor: {
            ...s.floor,
            items: [{ pos: s.hero.player.pos, item: testItem("bread") }],
          },
        };
      },
    },
    when: {
      desc: "持ち物を置く",
      run: (s) => advance(s, { type: "drop", item: 1 }),
    },
    yields: {
      desc: "置けず、ターンも進まない",
      run: (next, s) => expect(next).toBe(s),
    },
  });
});
