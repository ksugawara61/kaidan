import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import type { GameState, Item } from "../../domain/state/types.ts";
import {
  advance,
  fixture,
  type Over,
  testItem,
  withOver,
} from "../../rules/turn/fixture.ts";
import { spec } from "./spec.ts";

const HERE = { x: 1, y: 1 };
const KEEPER = 99;

/** 足元に foot が落ちていて、持ち物が inventory */
const standing = (foot: Item, over: Over = {}, price?: number): GameState =>
  withOver(
    withOver(fixture(["#####", "#@..#", "#####"]), {
      floor: {
        items: [
          { pos: HERE, item: foot, ...(price === undefined ? {} : { price }) },
        ],
      },
    }),
    over,
  );

/** 部屋全体が店（左の 2 マスが風呂敷）で、店主は右端に立つ */
const shop: Over = {
  floor: {
    rooms: [{ x: 1, y: 1, w: 3, h: 1 }],
    shop: {
      room: 0,
      keeper: KEEPER,
      angry: false,
      mat: { x: 1, y: 1, w: 2, h: 1 },
    },
    enemies: [
      {
        id: KEEPER,
        kind: "shopkeeper",
        pos: { x: 3, y: 1 },
        hp: 80,
        maxHp: 80,
        atk: 14,
        def: 6,
        energy: 0,
      },
    ],
  },
};

const BREAD = testItem("bread", { id: 6 });
const POTION = testItem("potion-heal", { id: 5 });

describe("underfoot", () => {
  specIt(spec, "swap", {
    given: {
      desc: "薬を持ち、足元にパンが落ちている",
      run: () => standing(BREAD, { bag: { inventory: [POTION] } }),
    },
    when: {
      desc: "薬と足元のパンを交換する",
      run: (state) => ({
        state,
        next: advance(state, { type: "swap", item: 5 }),
      }),
    },
    yields: [
      {
        desc: "パンが持ち物に入り、薬が足元に置かれる",
        run: ({ next }) => {
          expect(next.bag.inventory).toEqual([BREAD]);
          expect(next.floor.items).toEqual([{ pos: HERE, item: POTION }]);
        },
      },
      {
        desc: "1 ターン進む",
        run: ({ state, next }) => expect(next.turn).toBe(state.turn + 1),
      },
    ],
  });

  specIt(spec, "eat", {
    given: {
      desc: "おなかが減っていて、足元にパンが落ちている",
      run: () =>
        standing(BREAD, {
          hero: { fullness: 20 },
          bag: { inventory: [POTION] },
        }),
    },
    when: {
      desc: "足元のパンを拾わずに食べる",
      run: (state) => advance(state, { type: "use", item: 6 }),
    },
    yields: {
      desc: "満腹度が戻り、パンは足元からなくなり、持ち物は変わらない",
      run: (next: GameState) => {
        expect(next.hero.fullness).toBeGreaterThan(20);
        expect(next.floor.items).toEqual([]);
        expect(next.bag.inventory).toEqual([POTION]);
      },
    },
  });

  specIt(spec, "shoot", {
    given: {
      desc: "右を向いていて、足元に矢が 5 本落ちている",
      run: () =>
        standing(testItem("arrow", { id: 7, count: 5 }), {
          hero: { facing: "right" },
        }),
    },
    when: {
      desc: "足元の矢を拾わずに撃つ",
      run: (state) => advance(state, { type: "use", item: 7 }),
    },
    yields: {
      desc: "残りの 4 本は足元に残る",
      run: (next: GameState) => {
        const here = next.floor.items.find((f) => f.pos.x === HERE.x);
        expect(here?.item).toMatchObject({ kind: "arrow", count: 4 });
        expect(next.bag.inventory).toEqual([]);
      },
    },
  });

  specIt(spec, "gear", {
    given: {
      desc: "足元に剣が落ちている",
      run: () => standing(testItem("sword", { id: 8 })),
    },
    when: {
      desc: "足元の剣を拾わずに使う",
      run: (state) => ({
        state,
        next: advance(state, { type: "use", item: 8 }),
      }),
    },
    yields: {
      desc: "装備できず、ターンも進まない",
      run: ({ state, next }) => {
        expect(next.bag.equipment).toEqual({});
        expect(next.turn).toBe(state.turn);
        expect(next.log.at(-1)).toContain("拾わないと装備できない");
      },
    },
  });

  specIt(spec, "shop.use", {
    given: {
      desc: "店の中で、足元に売り物のパンがある",
      run: () =>
        standing(BREAD, { ...shop, hero: { ...shop.hero, fullness: 20 } }, 50),
    },
    when: {
      desc: "足元のパンを拾わずに食べる",
      run: (state) => advance(state, { type: "use", item: 6 }),
    },
    yields: {
      desc: "まだ払っていないので食べられず、ターンも進まない",
      run: (next: GameState) => {
        expect(next.hero.fullness).toBe(20);
        expect(next.floor.items).toHaveLength(1);
        expect(next.log.at(-1)).toBe("まだ払っていない。");
      },
    },
  });

  specIt(spec, "shop.swap", {
    given: {
      desc: "店の中で、薬を持ち、足元に売り物のパンがある",
      run: () => standing(BREAD, { ...shop, bag: { inventory: [POTION] } }, 50),
    },
    when: {
      desc: "薬と足元のパンを交換する",
      run: (state) => advance(state, { type: "swap", item: 5 }),
    },
    yields: [
      {
        desc: "パンは払っていない物として持ち物に入る",
        run: (next) =>
          expect(next.bag.inventory).toEqual([{ ...BREAD, unpaid: 50 }]),
      },
      {
        desc: "薬は売り場に置かれ、まだお金は受け取らない",
        run: (next) => {
          expect(next.floor.items).toEqual([
            { pos: HERE, item: POTION, selling: 25 },
          ]);
          expect(next.bag.gold).toBe(0);
        },
      },
    ],
  });
});
