import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { createRng } from "../../domain/rng/rng.ts";
import type { Item } from "../../domain/state/types.ts";
import {
  createItem,
  equipmentBonus,
  ITEM_DEFS,
  itemName,
  pickItemKind,
  summarizeItem,
} from "./items.ts";
import { spec } from "./spec.ts";

const item = (kind: Item["kind"], over: Partial<Item> = {}): Item => ({
  id: 1,
  kind,
  count: 1,
  plus: 0,
  ...over,
});

describe("items", () => {
  specIt(spec, "name", {
    when: {
      desc: "道具の名前を出す",
      run: () =>
        [
          item("arrow", { count: 7 }),
          item("sword", { plus: 2 }),
          item("dagger", { plus: -1 }),
          item("wood-shield"),
        ].map(itemName),
    },
    yields: [
      {
        desc: "矢は本数が付く",
        run: (names) => expect(names[0]).toBe("木の矢 7 本"),
      },
      {
        desc: "武器・盾は +値が付き、+0 なら付かない",
        run: (names) =>
          expect(names.slice(1)).toEqual(["剣+2", "短剣-1", "木の盾"]),
      },
    ],
  });

  specIt(spec, "depth.kinds", {
    when: {
      desc: "地下 1 階に落ちている道具を何度も選ぶ",
      run: () => {
        const rng = createRng(3);
        return Array.from({ length: 300 }, () => pickItemKind(rng, 1));
      },
    },
    yields: {
      desc: "深い階から出る道具は選ばれない",
      run: (kinds) =>
        expect(kinds.every((k) => ITEM_DEFS[k].minDepth <= 1)).toBe(true),
    },
  });

  specIt(spec, "create", {
    when: {
      desc: "矢と武器を作る",
      run: () => {
        const rng = createRng(9);
        return Array.from({ length: 100 }, (_, i) => [
          createItem(rng, i, "arrow"),
          createItem(rng, i, "sword"),
        ]);
      },
    },
    yields: [
      {
        desc: "矢は 5〜12 本の束になる",
        run: (pairs) => {
          const counts = pairs.map(([a]) => a?.count ?? 0);
          expect(Math.min(...counts)).toBeGreaterThanOrEqual(5);
          expect(Math.max(...counts)).toBeLessThanOrEqual(12);
        },
      },
      {
        desc: "武器の +値は -1〜+2",
        run: (pairs) =>
          expect(new Set(pairs.map(([, w]) => w?.plus))).toEqual(
            new Set([-1, 0, 1, 2]),
          ),
      },
    ],
  });

  specIt(spec, "summary", {
    given: {
      desc: "剣を装備し、パンを持っている",
      run: () => ({
        inventory: [item("sword", { id: 1 }), item("bread", { id: 2 })],
        equipment: { weapon: 1 },
      }),
    },
    when: {
      desc: "持ち物の画面に出す形にまとめる",
      run: ({ inventory, equipment }) =>
        inventory.map((i) => summarizeItem(i, equipment)),
    },
    yields: [
      {
        desc: "装備中の剣は「外す」になる",
        run: ([sword]) =>
          expect(sword).toEqual({
            id: 1,
            name: "剣",
            verb: "外す",
            equipped: true,
          }),
      },
      {
        desc: "パンは「食べる」になる",
        run: ([, bread]) => expect(bread?.verb).toBe("食べる"),
      },
    ],
  });

  specIt(spec, "bonus", {
    given: {
      desc: "+1 の剣と +0 の木の盾を装備している",
      run: () => ({
        inventory: [
          item("sword", { id: 1, plus: 1 }),
          item("wood-shield", { id: 2 }),
        ],
        equipment: { weapon: 1, shield: 2 },
      }),
    },
    when: {
      desc: "装備の上乗せを求める",
      run: ({ inventory, equipment }) => equipmentBonus(inventory, equipment),
    },
    yields: {
      desc: "攻撃に剣の強さ +1、防御に盾の強さが乗る",
      run: (bonus) => expect(bonus).toEqual({ atk: 5, def: 2 }),
    },
  });
});
