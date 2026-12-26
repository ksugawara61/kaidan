import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { createRng } from "../../domain/rng/rng.ts";
import type { GameState } from "../../domain/state/types.ts";
import { fixture, testItem } from "../../rules/turn/fixture.ts";
import { step } from "../../rules/turn/game.ts";
import { spec } from "./spec.ts";
import { stockShop } from "./stock.ts";

const ROOMS = [0, 1, 2, 3].map((i) => ({ x: i * 10, y: 1, w: 5, h: 5 }));
const STAIRS = { x: 31, y: 2 };
/** 部屋の中だけが床の、40 × 7 マスの盤面 */
const MAP = fixture(
  Array.from({ length: 7 }, (_row, y) =>
    Array.from({ length: 40 }, (_cell, x) =>
      ROOMS.some((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h)
        ? "."
        : "#",
    ).join(""),
  ).map((row, y) => (y === 1 ? `@${row.slice(1)}` : row)),
).map;
const KEEPER = 99;

const PLAYER = fixture(["#@#"]).player;
const NEXT = { x: 6, y: 1 };

/** 左の 2 マスが店の外、右の 5 マスが店。店主は右端に立つ */
const inShop = (gold: number, over: Partial<GameState> = {}): GameState => {
  const s = fixture(["#########", "#..@....#", "#########"]);
  return {
    ...s,
    rooms: [
      { x: 1, y: 1, w: 2, h: 1 },
      { x: 3, y: 1, w: 5, h: 1 },
    ],
    gold,
    shop: { room: 1, keeper: KEEPER, angry: false },
    enemies: [
      {
        id: KEEPER,
        kind: "shopkeeper",
        pos: { x: 7, y: 1 },
        hp: 80,
        maxHp: 80,
        atk: 14,
        def: 6,
        energy: 0,
      },
    ],
    items: [{ pos: { x: 4, y: 1 }, item: testItem("bread"), price: 50 }],
    ...over,
  };
};

/** 売り物の上に歩き、足元から拾って、左へ歩いて店を出る */
const takeOut = (state: GameState) => {
  const on = step(state, { type: "move", dir: "right" });
  const picked = step(on, { type: "pickup" });
  const used = step(picked, { type: "use", item: 100 });
  const out = [1, 2, 3].reduce(
    (s) => step(s, { type: "move", dir: "left" }),
    picked,
  );
  return { on, picked, used, out };
};

describe("shop", () => {
  specIt(spec, "stock", {
    given: {
      desc: "部屋が 4 つあり、階段は最後の部屋にある",
      run: () => ({ map: MAP, rooms: ROOMS, stairs: STAIRS }),
    },
    when: {
      desc: "地下 1 階と地下 5 階で店を何度か開こうとする",
      run: (layout) => {
        const rng = createRng(5);
        const at = (depth: number) =>
          Array.from({ length: 40 }, () =>
            stockShop(rng, layout, { depth, firstId: 1 }),
          );
        return { shallow: at(1), deep: at(5) };
      },
    },
    yields: [
      {
        desc: "浅い階には開かない",
        run: ({ shallow }) =>
          expect(shallow.every((s) => s.shop === undefined)).toBe(true),
      },
      {
        desc: "深い階ではときどき開き、開始の部屋と階段の部屋は選ばない",
        run: ({ deep }) => {
          const rooms = deep.flatMap((s) => (s.shop ? [s.shop.room] : []));
          expect(rooms.length).toBeGreaterThan(0);
          expect(rooms.length).toBeLessThan(deep.length);
          expect(rooms).not.toContain(0);
          expect(rooms).not.toContain(3);
        },
      },
      {
        desc: "店主は部屋の隅に立ち、売り物にはどれも値段が付いている",
        run: ({ deep }) => {
          const open = deep.filter((s) => s.shop);
          for (const s of open) {
            const room = ROOMS[s.shop?.room ?? 0];
            expect(s.keeper?.pos).toEqual({ x: room?.x, y: room?.y });
            expect(s.items.length).toBeGreaterThan(0);
            expect(s.items.every((f) => (f.price ?? 0) > 0)).toBe(true);
          }
        },
      },
    ],
  });

  specIt(spec, "buy", {
    given: {
      desc: "店の中で、足りるお金を持って売り物の隣にいる",
      run: () => inShop(80),
    },
    when: { desc: "売り物の上に歩き、足元から拾って店を出る", run: takeOut },
    yields: [
      {
        desc: "乗っただけでは拾わない",
        run: ({ on }) => {
          expect(on.inventory).toEqual([]);
          expect(on.items).toHaveLength(1);
        },
      },
      {
        desc: "拾った物はまだ払っていない物になり、使えない",
        run: ({ picked, used }) => {
          expect(picked.inventory.at(-1)?.unpaid).toBe(50);
          expect(used.inventory).toEqual(picked.inventory);
          expect(used.turn).toBe(picked.turn);
        },
      },
      {
        desc: "店を出ると代金を払い、払った物になる",
        run: ({ out }) => {
          expect(out.gold).toBe(30);
          expect(out.inventory.every((i) => i.unpaid === undefined)).toBe(true);
          expect(out.shop?.angry).toBe(false);
        },
      },
    ],
  });

  specIt(spec, "steal", {
    given: {
      desc: "店の中で、お金を持たずに売り物の隣にいる",
      run: () => inShop(0),
    },
    when: { desc: "売り物の上に歩き、足元から拾って店を出る", run: takeOut },
    yields: [
      {
        desc: "店主が怒り、持ち出した物は自分の物になる",
        run: ({ out }) => {
          expect(out.shop?.angry).toBe(true);
          expect(out.inventory.some((i) => i.kind === "bread")).toBe(true);
          expect(out.inventory.every((i) => i.unpaid === undefined)).toBe(true);
        },
      },
      {
        desc: "怒った店主が動き出す",
        run: ({ out }) => expect(out.enemies[0]?.pos.x).toBeLessThan(7),
      },
    ],
  });

  specIt(spec, "sell", {
    given: {
      desc: "店の中で、自分の物を持っている",
      run: () => inShop(0, { items: [], inventory: [testItem("potion-heal")] }),
    },
    when: {
      desc: "店の床に置いてから店を出る",
      run: (state) => {
        const placed = step(state, { type: "drop", item: 100 });
        return { placed, out: step(placed, { type: "move", dir: "left" }) };
      },
    },
    yields: [
      {
        desc: "置いただけではお金を受け取らない",
        run: ({ placed }) => {
          expect(placed.gold).toBe(0);
          expect(placed.items[0]?.selling).toBe(25);
          expect(placed.inventory).toEqual([]);
        },
      },
      {
        desc: "店を出ると半値のお金を受け取り、置いた物は売り物になる",
        run: ({ out }) => {
          expect(out.gold).toBe(25);
          expect(out.items[0]?.price).toBe(50);
          expect(out.items[0]?.selling).toBeUndefined();
        },
      },
    ],
  });

  specIt(spec, "pay", {
    given: {
      desc: "店の売り物を拾い、足りるお金を持って店主の隣にいる",
      run: () =>
        inShop(80, {
          items: [],
          player: { ...PLAYER, pos: NEXT },
          inventory: [testItem("bread", { unpaid: 50 })],
        }),
    },
    when: {
      desc: "店主のほうへ歩く",
      run: (state) => step(state, { type: "move", dir: "right" }),
    },
    yields: [
      {
        desc: "その場で代金を払い、払った物になる",
        run: (next: GameState) => {
          expect(next.gold).toBe(30);
          expect(next.inventory[0]?.unpaid).toBeUndefined();
          expect(next.shop?.angry).toBe(false);
        },
      },
    ],
  });

  specIt(spec, "talk", {
    given: {
      desc: "店の中で、店主の隣にいる",
      run: () => inShop(0, { items: [], player: { ...PLAYER, pos: NEXT } }),
    },
    when: {
      desc: "店主のほうへ歩く",
      run: (state) => step(state, { type: "move", dir: "right" }),
    },
    yields: [
      {
        desc: "殴らずに話しかけ、店主は怒らない",
        run: (next: GameState) => {
          expect(next.enemies[0]?.hp).toBe(80);
          expect(next.shop?.angry).toBe(false);
          expect(next.log.at(-1)).toContain("店主「");
        },
      },
    ],
  });

  specIt(spec, "hurt", {
    given: {
      desc: "店の中で、店主のほうを向いて矢を持っている",
      run: () =>
        inShop(0, {
          items: [],
          facing: "right",
          inventory: [testItem("arrow", { count: 5 })],
        }),
    },
    when: {
      desc: "店主に矢を投げる",
      run: (state) => step(state, { type: "throw", item: 100 }),
    },
    yields: [
      {
        desc: "店主が怒る",
        run: (next: GameState) => {
          expect(next.enemies[0]?.hp).toBeLessThan(80);
          expect(next.shop?.angry).toBe(true);
        },
      },
    ],
  });

  specIt(spec, "gold", {
    given: {
      desc: "お金の山の隣にいる",
      run: (): GameState => ({
        ...fixture(["#####", "#@..#", "#####"]),
        goldPiles: [{ pos: { x: 2, y: 1 }, amount: 40 }],
      }),
    },
    when: {
      desc: "お金の上に歩く",
      run: (state) => step(state, { type: "move", dir: "right" }),
    },
    yields: [
      {
        desc: "お金が増え、山はなくなる",
        run: (next: GameState) => {
          expect(next.gold).toBe(40);
          expect(next.goldPiles).toEqual([]);
        },
      },
    ],
  });
});
