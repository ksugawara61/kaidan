import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import type { GameState, ItemKind, Knowledge } from "#game/types.ts";
import { fixture, testItem, testKnowledge, advance } from "../turn/fixture.ts";
import { spec } from "./spec.ts";

const right = { type: "move", dir: "right" } as const;

/**
 * 分からない薬 2 種類と、分かっている薬（力の薬）。swap なら回復と毒の本当の種類を入れ替える。
 * 入れ替えても、それぞれの id の見た目（プレイヤーに見えるもの）は同じになる
 */
const unknownPotions = (swap: boolean): GameState => {
  const base = testKnowledge(false);
  const [a, b]: [ItemKind, ItemKind] = swap
    ? ["potion-heal", "potion-poison"]
    : ["potion-poison", "potion-heal"];
  const knowledge: Knowledge = {
    ...base,
    identified: ["potion-strength"],
    appearances: {
      ...base.appearances,
      [a]: base.appearances["potion-poison"],
      [b]: base.appearances["potion-heal"],
    },
  };
  return fixture(["###", "#@#", "###"], {
    knowledge,
    inventory: [
      testItem(a, { id: 1 }),
      testItem(b, { id: 2 }),
      testItem("potion-strength", { id: 3 }),
      testItem(b, { id: 4 }),
    ],
  });
};
const sortedIds = (s: GameState): number[] =>
  advance(s, { type: "sort" }).bag.inventory.map((i) => i.id);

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
  specIt(spec, "sort.kinds", {
    given: {
      desc: "拾った順に、矢・パン・回復の薬・パン・砥石を持っている",
      run: () =>
        fixture(["###", "#@#", "###"], {
          inventory: [
            testItem("arrow", { id: 1, count: 5 }),
            testItem("bread", { id: 2 }),
            testItem("potion-heal", { id: 3 }),
            testItem("whetstone", { id: 4 }),
            testItem("big-bread", { id: 5 }),
            testItem("bread", { id: 6 }),
          ],
        }),
    },
    when: { desc: "並べ替える", run: (s) => advance(s, { type: "sort" }) },
    yields: [
      {
        desc: "食べ物・薬・矢・砥石の順にまとまり、同じ物は隣に並ぶ",
        run: (next) =>
          expect(next.bag.inventory.map((i) => i.id)).toEqual([
            2, 6, 5, 3, 1, 4,
          ]),
      },
      {
        desc: "手番を使わない",
        run: (next, s) => {
          expect(next.turn).toBe(s.turn);
          expect(next.floor).toBe(s.floor);
        },
      },
    ],
  });

  specIt(spec, "sort.unknown", {
    given: {
      desc: "まだ分からない薬を 2 種類と、分かっている薬を持っている",
      run: () => unknownPotions(false),
    },
    when: {
      desc: "並べ替える",
      run: (s) => ({ s, next: advance(s, { type: "sort" }) }),
    },
    yields: [
      {
        desc: "分かっている薬が先で、分からない薬は見た目の名前の順に並ぶ",
        run: ({ s, next }) => {
          const looks = next.bag.inventory.map(
            (i) => s.knowledge.appearances[i.kind]?.name,
          );
          expect(next.bag.inventory[0]?.id).toBe(3);
          const unknown = looks.slice(1);
          // 同じ見た目は隣に並ぶ
          expect(unknown[0] === unknown[1] || unknown[1] === unknown[2]).toBe(
            true,
          );
        },
      },
      {
        desc: "分からない薬の順は、本当の種類を入れ替えても変わらない",
        run: () =>
          expect(sortedIds(unknownPotions(true))).toEqual(
            sortedIds(unknownPotions(false)),
          ),
      },
    ],
  });

  specIt(spec, "sort.pickup-after", {
    given: {
      desc: "並べ替えたあと",
      run: () => {
        const s = fixture(["#####", "#@..#", "#####"], {
          inventory: [
            testItem("arrow", { id: 1, count: 5 }),
            testItem("bread", { id: 2 }),
          ],
        });
        const sorted = advance(s, { type: "sort" });
        return {
          ...sorted,
          floor: {
            ...sorted.floor,
            items: [
              { pos: { x: 2, y: 1 }, item: testItem("bread", { id: 3 }) },
            ],
          },
        };
      },
    },
    when: { desc: "道具を拾う", run: (s) => advance(s, right) },
    yields: {
      desc: "拾った物は持ち物の最後に付く",
      run: (next: GameState) =>
        expect(next.bag.inventory.map((i) => i.id)).toEqual([2, 1, 3]),
    },
  });
});
