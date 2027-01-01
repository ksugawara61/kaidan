import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { equipmentBonus } from "../../domain/bag/index.ts";
import { createRng } from "../../domain/rng/index.ts";
import type { Item } from "../../domain/state/types.ts";
import { ITEM_DEFS } from "./defs.ts";
import { createItem, itemName, pickItemKind } from "./index.ts";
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
          item("sword", { plus: -1 }),
          item("dagger", { plus: 0, wear: 3 }),
          item("wood-shield"),
        ].map(itemName),
    },
    yields: [
      {
        desc: "矢は本数が付く",
        run: (names) => expect(names[0]).toBe("木の矢 7 本"),
      },
      {
        desc: "武器・盾は傷んで下がった分が付き、傷んでいなければ付かない",
        run: (names) =>
          expect(names.slice(1)).toEqual(["剣-1", "短剣", "木の盾"]),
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
    yields: [
      {
        desc: "深い階から出る道具は選ばれない",
        run: (kinds) =>
          expect(kinds.every((k) => ITEM_DEFS[k].minDepth <= 1)).toBe(true),
      },
      {
        desc: "武器・盾は落ちておらず、砥石は落ちている",
        run: (kinds) => {
          const categories = kinds.map((k) => ITEM_DEFS[k].category);
          expect(categories).not.toContain("weapon");
          expect(categories).not.toContain("shield");
          expect(kinds).toContain("whetstone");
        },
      },
    ],
  });

  specIt(spec, "create", {
    when: {
      desc: "矢と剣を作る",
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
        desc: "剣は傷んでいない",
        run: (pairs) =>
          expect(pairs.every(([, w]) => w?.plus === 0)).toBe(true),
      },
    ],
  });

  specIt(spec, "bonus", {
    given: {
      desc: "1 傷んだ剣と、傷んでいない木の盾を装備している",
      run: () => ({
        inventory: [
          item("sword", { id: 1, plus: -1 }),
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
      desc: "攻撃に剣の強さ -1、防御に盾の強さが乗る",
      run: (bonus) => expect(bonus).toEqual({ atk: 1, def: 1 }),
    },
  });
});
