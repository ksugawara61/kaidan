import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { testItem } from "#game/rules/turn/fixture.ts";
import { INVENTORY_LIMIT } from "#game/shared/item/index.ts";
import type { Item } from "#game/shared/item/types.ts";
import {
  addItem,
  clearUnpaid,
  decrementItem,
  holdItem,
  equipmentBonus,
  removeItem,
  replaceGear,
  spendOne,
} from "./index.ts";
import { spec } from "./spec.ts";
import type { Bag } from "./types.ts";

const sword = testItem("sword", { id: 1 });
const shield = testItem("wood-shield", { id: 2 });
const bread = testItem("bread", { id: 3 });

/** お金も素材も持っていない */
const EMPTY = { gold: 0, materials: {} } as const;

const armed: Bag = {
  inventory: [bread],
  equipment: { weapon: sword, shield },
  ...EMPTY,
};

const ids = (bag: Bag): number[] => bag.inventory.map((i) => i.id);

describe("bag", () => {
  specIt(spec, "gear.apart", {
    given: { desc: "剣と木の盾を装備し、パンを持っている", run: () => armed },
    when: { desc: "持ち物を数える", run: (bag: Bag) => ids(bag) },
    yields: {
      desc: "装備は持ち物に入らず、パンの 1 つだけ",
      run: (held: number[]) => expect(held).toEqual([3]),
    },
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

  specIt(spec, "add.last", {
    given: {
      desc: "剣と木の盾を装備し、道具を 19 個持っている",
      run: (): Bag => ({
        ...armed,
        inventory: Array.from({ length: INVENTORY_LIMIT - 1 }, (_, i) =>
          testItem("potion-heal", { id: 10 + i }),
        ),
      }),
    },
    when: {
      desc: "パンを足す",
      run: (bag: Bag) => addItem(bag, testItem("bread", { id: 99 })),
    },
    yields: {
      desc: "装備は数えないので、20 個目として入る",
      run: (bag: Bag | undefined) =>
        expect(bag?.inventory.length).toBe(INVENTORY_LIMIT),
    },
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

  specIt(spec, "replace.gear", {
    given: { desc: "剣と木の盾を装備し、パンを持っている", run: () => armed },
    when: {
      desc: "武器の枠を傷んだ剣に入れ替える",
      run: (bag: Bag) =>
        replaceGear(bag, "weapon", { ...sword, plus: -1, wear: 3 }),
    },
    yields: {
      desc: "武器の枠だけ入れ替わり、盾と持ち物は変わらない",
      run: (bag: Bag) => {
        expect(bag.equipment).toEqual({
          weapon: { ...sword, plus: -1, wear: 3 },
          shield,
        });
        expect(bag.inventory).toBe(armed.inventory);
      },
    },
  });

  specIt(spec, "gear.bonus", {
    given: {
      desc: "傷んで 1 下がった剣と木の盾を装備している",
      run: (): Bag => ({
        ...armed,
        equipment: { weapon: { ...sword, plus: -1 }, shield },
      }),
    },
    when: {
      desc: "装備の上乗せを出す",
      run: (bag: Bag) => equipmentBonus(bag.equipment),
    },
    yields: {
      desc: "下がった分を引いた強さが攻撃・防御に乗る",
      // 剣 2・木の盾 1
      run: (bonus) => expect(bonus).toEqual({ atk: 1, def: 1 }),
    },
  });

  specIt(spec, "unpaid.clear", {
    given: {
      desc: "払っていない物と払い済みの物を持っている",
      run: (): Bag => ({
        inventory: [testItem("bread", { id: 1, unpaid: 20 }), bread],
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
        inventory: [bread, testItem("arrow", { id: 4, count: 2, unpaid: 10 })],
        equipment: { weapon: sword },
        gold: 30,
        materials: { bone: 2 },
      }),
    },
    when: {
      desc: "bag のどの関数でも持ち物か装備を変える",
      run: (bag: Bag) => [
        removeItem(bag, 3),
        spendOne(bag, bread),
        decrementItem(bag, 4),
        addItem(bag, testItem("arrow", { id: 9 })),
        holdItem(bag, bread),
        replaceGear(bag, "weapon", { ...sword, plus: -1 }),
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
