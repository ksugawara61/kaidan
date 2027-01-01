import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { roomAt } from "../../../../../../../systems/fov/vision.ts";
import { createRng } from "../../../../../../shared/rng/index.ts";
import {
  advance,
  fixture,
  shopFixture,
  testItem,
  withOver,
} from "../../../../../rules/turn/fixture.ts";
import type { GameState, Pos, RoomRect } from "../../../../../types.ts";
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
).floor.map;

/** inner が outer の中にすっかり収まっているか */
const inside = (outer: RoomRect, inner: RoomRect): boolean =>
  inner.x >= outer.x &&
  inner.y >= outer.y &&
  inner.x + inner.w <= outer.x + outer.w &&
  inner.y + inner.h <= outer.y + outer.h;

/** 四角から p までの、上下左右に数えた距離 */
const gap = (rect: RoomRect, p: Pos): number =>
  Math.max(rect.x - p.x, 0, p.x - (rect.x + rect.w - 1)) +
  Math.max(rect.y - p.y, 0, p.y - (rect.y + rect.h - 1));

const PLAYER = fixture(["#@#"]).hero.player;
const NEXT = { x: 5, y: 1 };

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
        desc: "部屋の中に 3 × 3 の風呂敷を敷き、売り物は風呂敷の上にだけ並び、どれにも値段が付いている",
        run: ({ deep }) => {
          for (const s of deep.filter((d) => d.shop)) {
            const room = ROOMS[s.shop?.room ?? 0] as RoomRect;
            const mat = s.shop?.mat as RoomRect;
            expect([mat.w, mat.h]).toEqual([3, 3]);
            expect(inside(room, mat)).toBe(true);
            expect(s.items.length).toBeGreaterThan(0);
            expect(s.items.every((f) => roomAt([mat], f.pos))).toBe(true);
            expect(s.items.every((f) => (f.price ?? 0) > 0)).toBe(true);
          }
        },
      },
      {
        desc: "店主は風呂敷の外の、風呂敷の上下左右の隣に立つ",
        run: ({ deep }) => {
          for (const s of deep.filter((d) => d.shop)) {
            const room = ROOMS[s.shop?.room ?? 0] as RoomRect;
            const mat = s.shop?.mat as RoomRect;
            const at = s.keeper?.pos as Pos;
            expect(roomAt([room], at)).toBeDefined();
            expect(roomAt([mat], at)).toBeUndefined();
            expect(gap(mat, at)).toBe(1);
          }
        },
      },
    ],
  });

  specIt(spec, "pick", {
    given: {
      desc: "風呂敷の上で、売り物の隣にいる",
      run: () => shopFixture(80),
    },
    when: {
      desc: "売り物の上に歩き、足元から拾う",
      run: (state) => {
        const on = advance(state, { type: "move", dir: "right" });
        const picked = advance(on, { type: "pickup" });
        const used = advance(picked, { type: "use", item: 100 });
        return { on, picked, used };
      },
    },
    yields: [
      {
        desc: "乗っただけでは拾わない",
        run: ({ on }) => {
          expect(on.bag.inventory).toEqual([]);
          expect(on.floor.items).toHaveLength(1);
        },
      },
      {
        desc: "拾った物はまだ払っていない物になり、使えない",
        run: ({ picked, used }) => {
          expect(picked.bag.inventory.at(-1)?.unpaid).toBe(50);
          expect(used.bag.inventory).toEqual(picked.bag.inventory);
          expect(used.turn).toBe(picked.turn);
        },
      },
    ],
  });

  specIt(spec, "pay", {
    given: {
      desc: "店の売り物を拾い、足りるお金を持って店主の隣にいる",
      run: () =>
        shopFixture(80, {
          floor: { items: [] },
          hero: { player: { ...PLAYER, pos: NEXT } },
          bag: { inventory: [testItem("bread", { unpaid: 50 })] },
        }),
    },
    when: {
      desc: "店主のほうへ歩く",
      run: (state) => advance(state, { type: "move", dir: "right" }),
    },
    yields: [
      {
        desc: "その場で代金を払い、払った物になる",
        run: (next: GameState) => {
          expect(next.bag.gold).toBe(30);
          expect(next.bag.inventory[0]?.unpaid).toBeUndefined();
          expect(next.floor.shop?.angry).toBe(false);
        },
      },
    ],
  });

  specIt(spec, "talk", {
    given: {
      desc: "店の中で、店主の隣にいる",
      run: () =>
        shopFixture(0, {
          floor: { items: [] },
          hero: { player: { ...PLAYER, pos: NEXT } },
        }),
    },
    when: {
      desc: "店主のほうへ歩く",
      run: (state) => advance(state, { type: "move", dir: "right" }),
    },
    yields: [
      {
        desc: "殴らずに話しかけ、店主は怒らない",
        run: (next: GameState) => {
          expect(next.floor.enemies[0]?.hp).toBe(80);
          expect(next.floor.shop?.angry).toBe(false);
          expect(next.log.at(-1)).toContain("店主「");
        },
      },
    ],
  });

  specIt(spec, "hurt", {
    given: {
      desc: "店の中で、店主のほうを向いて矢を持っている",
      run: () =>
        shopFixture(0, {
          floor: { items: [] },
          hero: { facing: "right" },
          bag: { inventory: [testItem("arrow", { count: 5 })] },
        }),
    },
    when: {
      desc: "店主に矢を投げる",
      run: (state) => advance(state, { type: "throw", item: 100 }),
    },
    yields: [
      {
        desc: "店主が怒る",
        run: (next: GameState) => {
          expect(next.floor.enemies[0]?.hp).toBeLessThan(80);
          expect(next.floor.shop?.angry).toBe(true);
        },
      },
    ],
  });

  specIt(spec, "gold", {
    given: {
      desc: "お金の山の隣にいる",
      run: (): GameState =>
        withOver(fixture(["#####", "#@..#", "#####"]), {
          floor: {
            goldPiles: [{ pos: { x: 2, y: 1 }, amount: 40 }],
          },
        }),
    },
    when: {
      desc: "お金の上に歩く",
      run: (state) => advance(state, { type: "move", dir: "right" }),
    },
    yields: [
      {
        desc: "お金が増え、山はなくなる",
        run: (next: GameState) => {
          expect(next.bag.gold).toBe(40);
          expect(next.floor.goldPiles).toEqual([]);
        },
      },
    ],
  });

  specIt(spec, "closed", {
    given: {
      desc: "店で払っていない物を持ち、風呂敷に売る物を置き、店主に確認されている",
      run: (): GameState => {
        const shop = shopFixture(0);
        return {
          ...shop,
          bag: {
            ...shop.bag,
            inventory: [testItem("arrow", { id: 7, count: 3, unpaid: 30 })],
          },
          floor: {
            ...shop.floor,
            items: [
              ...shop.floor.items,
              {
                pos: { x: 5, y: 1 },
                item: testItem("sword", { id: 8 }),
                selling: 40,
              },
            ],
            prompt: { dir: "right" },
          },
        };
      },
    },
    when: {
      desc: "店主が倒れたあとに 1 手待つ",
      run: (state: GameState) =>
        advance(
          { ...state, floor: { ...state.floor, enemies: [] } },
          { type: "wait" },
        ),
    },
    yields: [
      {
        desc: "店も店主の確認もなくなる",
        run: (s) => {
          expect(s.floor.shop).toBeUndefined();
          expect(s.floor.prompt).toBeUndefined();
        },
      },
      {
        desc: "床の売り物の値段と、売るために置いた印が外れる",
        run: (s) => {
          expect(s.floor.items).toHaveLength(2);
          for (const f of s.floor.items) {
            expect(f.price).toBeUndefined();
            expect(f.selling).toBeUndefined();
          }
        },
      },
      {
        desc: "持ち物の払っていない印が外れる",
        run: (s) =>
          expect(s.bag.inventory.map((i) => i.unpaid)).toEqual([undefined]),
      },
    ],
  });
});
