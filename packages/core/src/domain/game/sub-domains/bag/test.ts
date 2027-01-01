import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { testItem } from "../../../../rules/turn/fixture.ts";
import { INVENTORY_LIMIT } from "../../shared/item/index.ts";
import type { Item } from "../../shared/item/types.ts";
import {
  addItem,
  clearUnpaid,
  decrementItem,
  holdItem,
  removeItem,
  replaceItem,
  spendOne,
  toggleEquip,
} from "./index.ts";
import { spec } from "./spec.ts";
import type { Bag } from "./types.ts";

const sword = testItem("sword", { id: 1 });
const shield = testItem("wood-shield", { id: 2 });
const bread = testItem("bread", { id: 3 });

/** お金も素材も持っていない */
const EMPTY = { gold: 0, materials: {} } as const;

const armed: Bag = {
  inventory: [sword, shield, bread],
  equipment: { weapon: 1, shield: 2 },
  ...EMPTY,
};

const ids = (bag: Bag): number[] => bag.inventory.map((i) => i.id);

describe("bag", () => {
  specIt(spec, "remove.equipped", {
    given: { desc: "剣と木の盾を装備している", run: () => armed },
    when: {
      desc: "剣を持ち物からなくす",
      run: (bag: Bag) => removeItem(bag, 1),
    },
    yields: [
      {
        desc: "持ち物から剣が消える",
        run: (bag) => expect(ids(bag)).toEqual([2, 3]),
      },
      {
        desc: "武器の枠は空き、盾は装備したまま",
        run: (bag) => expect(bag.equipment).toEqual({ shield: 2 }),
      },
    ],
  });

  specIt(spec, "remove.loose", {
    given: { desc: "剣を装備し、パンを持っている", run: () => armed },
    when: {
      desc: "パンを持ち物からなくす",
      run: (bag: Bag) => ({ before: bag, after: removeItem(bag, 3) }),
    },
    yields: {
      desc: "装備は同じ値のまま",
      run: ({ before, after }: { before: Bag; after: Bag }) =>
        expect(after.equipment).toBe(before.equipment),
    },
  });

  specIt(spec, "spend.one", {
    given: {
      desc: "5 本の矢の束と、1 本だけの矢の束",
      run: (): Bag => ({
        inventory: [
          testItem("arrow", { id: 1, count: 5 }),
          testItem("arrow", { id: 2, count: 1 }),
        ],
        equipment: {},
        ...EMPTY,
      }),
    },
    when: {
      desc: "それぞれ 1 本減らす",
      run: (bag: Bag) =>
        bag.inventory.reduce((b: Bag, i: Item) => spendOne(b, i), bag),
    },
    yields: [
      {
        desc: "5 本の束は 4 本になる",
        run: (bag) => expect(bag.inventory[0]?.count).toBe(4),
      },
      {
        desc: "1 本の束は持ち物からなくなる",
        run: (bag) => expect(ids(bag)).toEqual([1]),
      },
    ],
  });

  specIt(spec, "decrement.zero", {
    given: {
      desc: "回数が 1 の杖",
      run: (): Bag => ({
        inventory: [testItem("staff-bolt", { id: 1, count: 1 })],
        equipment: {},
        ...EMPTY,
      }),
    },
    when: {
      desc: "2 回、回数を減らす",
      run: (bag: Bag) => decrementItem(decrementItem(bag, 1), 1),
    },
    yields: {
      desc: "回数は -1 になっても持ち物に残る（振れるかは呼び出し側が見る）",
      run: (bag: Bag) => expect(bag.inventory[0]?.count).toBe(-1),
    },
  });

  specIt(spec, "add.bundle", {
    given: {
      desc: "払っていない 3 本の矢の束を持っている",
      run: (): Bag => ({
        inventory: [testItem("arrow", { id: 1, count: 3, unpaid: 30 })],
        equipment: {},
        ...EMPTY,
      }),
    },
    when: {
      desc: "2 本の矢（払い済み）を足す",
      run: (bag: Bag) => addItem(bag, testItem("arrow", { id: 9, count: 2 })),
    },
    yields: [
      {
        desc: "同じ束の 5 本になる",
        run: (bag) => {
          expect(bag?.inventory.map((i) => [i.id, i.count])).toEqual([[1, 5]]);
        },
      },
      {
        desc: "払っていない代金はそのまま残る",
        run: (bag) => expect(bag?.inventory[0]?.unpaid).toBe(30),
      },
    ],
  });

  specIt(spec, "add.full", {
    given: {
      desc: "持ち物がいっぱい",
      run: (): Bag => ({
        inventory: Array.from({ length: INVENTORY_LIMIT }, (_, id) =>
          testItem("potion-heal", { id }),
        ),
        equipment: {},
        ...EMPTY,
      }),
    },
    when: {
      desc: "パンを足す・上限を見ずにパンを持つ",
      run: (bag: Bag) => {
        const loaf = testItem("bread", { id: 99 });
        return { added: addItem(bag, loaf), held: holdItem(bag, loaf) };
      },
    },
    yields: [
      {
        desc: "足すときは undefined",
        run: ({ added }) => expect(added).toBeUndefined(),
      },
      {
        desc: "上限を見ずに持つときは最後に入る",
        run: ({ held }) => {
          expect(held.inventory).toHaveLength(INVENTORY_LIMIT + 1);
          expect(held.inventory.at(-1)?.id).toBe(99);
        },
      },
    ],
  });

  specIt(spec, "equip.toggle", {
    given: {
      desc: "剣を持っていて、何も装備していない",
      run: (): Bag => ({ inventory: [sword], equipment: {}, ...EMPTY }),
    },
    when: {
      desc: "剣を 2 回装備する",
      run: (bag: Bag) => {
        const once = toggleEquip(bag, sword);
        return { once, twice: toggleEquip(once, sword) };
      },
    },
    yields: [
      {
        desc: "1 回目で武器の枠に入る",
        run: ({ once }) => expect(once.equipment.weapon).toBe(1),
      },
      {
        desc: "2 回目で外れる",
        run: ({ twice }) => expect(twice.equipment.weapon).toBeUndefined(),
      },
    ],
  });

  specIt(spec, "replace.item", {
    given: { desc: "剣を装備している", run: () => armed },
    when: {
      desc: "傷んだ剣に入れ替える",
      run: (bag: Bag) => replaceItem(bag, { ...sword, plus: -1, wear: 3 }),
    },
    yields: {
      desc: "同じ場所の剣が入れ替わり、装備は変わらない",
      run: (bag: Bag) => {
        expect(bag.inventory[0]).toEqual({ ...sword, plus: -1, wear: 3 });
        expect(bag.equipment).toEqual(armed.equipment);
      },
    },
  });

  specIt(spec, "unpaid.clear", {
    given: {
      desc: "払っていない物と払い済みの物を持っている",
      run: (): Bag => ({
        inventory: [testItem("bread", { id: 1, unpaid: 20 }), sword],
        equipment: {},
        ...EMPTY,
      }),
    },
    when: { desc: "払っていない印を外す", run: (bag: Bag) => clearUnpaid(bag) },
    yields: {
      desc: "どの持ち物にも印がない",
      run: (bag: Bag) =>
        expect(bag.inventory.every((i) => !("unpaid" in i))).toBe(true),
    },
  });

  specIt(spec, "keep.purse", {
    given: {
      desc: "お金と素材も持っている",
      run: (): Bag => ({
        inventory: [sword, testItem("arrow", { id: 4, count: 2, unpaid: 10 })],
        equipment: { weapon: 1 },
        gold: 30,
        materials: { bone: 2 },
      }),
    },
    when: {
      desc: "bag のどの関数でも持ち物か装備を変える",
      run: (bag: Bag) => [
        removeItem(bag, 1),
        spendOne(bag, sword),
        decrementItem(bag, 4),
        addItem(bag, testItem("arrow", { id: 9 })),
        holdItem(bag, bread),
        replaceItem(bag, { ...sword, plus: -1 }),
        toggleEquip(bag, sword),
        clearUnpaid(bag),
      ],
    },
    yields: {
      desc: "お金と素材はそのまま残る",
      run: (bags: readonly (Bag | undefined)[]) => {
        for (const bag of bags)
          expect(bag).toMatchObject({ gold: 30, materials: { bone: 2 } });
      },
    },
  });
});
