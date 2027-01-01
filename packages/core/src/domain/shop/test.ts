import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import type { Item } from "../../domain/state/types.ts";
import { priceOf, sellPriceOf } from "./index.ts";
import { spec } from "./spec.ts";

const item = (kind: Item["kind"], over: Partial<Item> = {}): Item => ({
  id: 1,
  kind,
  count: 1,
  plus: 0,
  ...over,
});

describe("shop-price", () => {
  specIt(spec, "price", {
    given: {
      desc: "パン・回復の薬・矢 10 本・強さ +2 の剣がある",
      run: () => ({
        bread: item("bread"),
        potion: item("potion-heal"),
        arrows: item("arrow", { count: 10 }),
        arrow: item("arrow"),
        sword: item("sword"),
        sharp: item("sword", { plus: 2 }),
      }),
    },
    when: {
      desc: "値段と売り値を調べる",
      run: (items) => ({
        items,
        price: (i: Item) => priceOf(i),
      }),
    },
    yields: [
      {
        desc: "矢は本数に、武器は強さに応じて高くなる",
        run: ({ items, price }) => {
          expect(price(items.arrows)).toBe(price(items.arrow) * 10);
          expect(price(items.sharp)).toBeGreaterThan(price(items.sword));
          expect(price(items.potion)).toBeGreaterThan(0);
          expect(price(items.bread)).toBeGreaterThan(0);
        },
      },
      {
        desc: "売り値は値段の半分",
        run: ({ items }) =>
          expect(sellPriceOf(items.potion)).toBe(priceOf(items.potion) / 2),
      },
    ],
  });
});
