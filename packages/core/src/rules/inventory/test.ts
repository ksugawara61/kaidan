import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import type { GameState } from "../../domain/game/types.ts";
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

  specIt(spec, "drop.floor", {
    given: {
      desc: "装備している盾がある",
      run: () =>
        fixture(["###", "#@#", "###"], {
          inventory: [testItem("wood-shield")],
          equipment: { shield: 100 },
        }),
    },
    when: {
      desc: "盾を足元に置く",
      run: (s) => advance(s, { type: "drop", item: 100 }),
    },
    yields: [
      {
        desc: "盾が床に落ちる",
        run: (next) =>
          expect(next.floor.items.map((f) => f.item.kind)).toEqual([
            "wood-shield",
          ]),
      },
      {
        desc: "装備も外れる",
        run: (next) => expect(next.bag.equipment.shield).toBeUndefined(),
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
