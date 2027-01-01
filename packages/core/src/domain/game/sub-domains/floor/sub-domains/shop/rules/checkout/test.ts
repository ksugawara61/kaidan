import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import type { ShopAnswer } from "../../../../../../action.ts";
import { summarizeGame } from "../../../../../../rules/summary/index.ts";
import {
  advance,
  fixture,
  shopFixture,
  testItem,
} from "../../../../../../rules/turn/fixture.ts";
import { deserialize, serialize } from "../../../../../../save.ts";
import type { GameState } from "../../../../../../types.ts";
import { spec } from "./spec.ts";

const PLAYER = fixture(["#@#"]).hero.player;
const BREAD = testItem("bread", { unpaid: 50 });

/** 払っていない物を持って、風呂敷の左端に立っている */
const holding = (gold: number): GameState =>
  shopFixture(gold, { floor: { items: [] }, bag: { inventory: [BREAD] } });

/** 風呂敷の左端から、店の外（左）へ歩こうとする */
const leave = (state: GameState): GameState =>
  advance(state, { type: "move", dir: "left" });

const answer = (state: GameState, choice: ShopAnswer): GameState =>
  advance(state, { type: "answer", choice });

/** 売り物の上に歩いて足元から拾い、左へ歩いて風呂敷の外へ出ようとする */
const takeOut = (state: GameState) => {
  const on = advance(state, { type: "move", dir: "right" });
  const picked = advance(on, { type: "pickup" });
  const edge = advance(picked, { type: "move", dir: "left" });
  return { edge, asked: leave(edge) };
};

describe("checkout", () => {
  specIt(spec, "buy", {
    given: {
      desc: "風呂敷の上で、足りるお金を持って売り物の隣にいる",
      run: () => shopFixture(80),
    },
    when: {
      desc: "売り物の上に歩いて足元から拾い、風呂敷の外へ歩いて「払う」を選ぶ",
      run: (state) => {
        const taken = takeOut(state);
        return { ...taken, paid: answer(taken.asked, "pay") };
      },
    },
    yields: [
      {
        desc: "外へ歩こうとすると、動く前に店主が代金を言い、手番は使わない",
        run: ({ edge, asked }) => {
          expect(asked.floor.prompt).toEqual({ dir: "left" });
          expect(asked.hero.player.pos).toEqual(edge.hero.player.pos);
          expect(asked.turn).toBe(edge.turn);
          expect(asked.log.at(-1)).toContain("50 ゴールド");
          expect(summarizeGame(asked).checkout).toEqual({
            owed: 50,
            sales: 0,
            canPay: true,
          });
        },
      },
      {
        desc: "払うと代金を払って払った物になり、風呂敷の外へ出る",
        run: ({ asked, paid }) => {
          expect(paid.bag.gold).toBe(30);
          expect(paid.bag.inventory.every((i) => i.unpaid === undefined)).toBe(
            true,
          );
          expect(paid.floor.prompt).toBeUndefined();
          expect(paid.hero.player.pos).toEqual({ x: 2, y: 1 });
          expect(paid.turn).toBe(asked.turn + 1);
          expect(paid.floor.shop?.angry).toBe(false);
        },
      },
    ],
  });

  specIt(spec, "short", {
    given: {
      desc: "風呂敷の上で、足りないお金を持って払っていない物を持っている",
      run: () => holding(10),
    },
    when: {
      desc: "風呂敷の外へ歩いて「払う」を選ぶ",
      run: (state) => {
        const asked = leave(state);
        return { asked, tried: answer(asked, "pay") };
      },
    },
    yields: [
      {
        desc: "店主はお金が足りないと言い、払えるかが分かる",
        run: ({ asked }) => {
          expect(asked.log.at(-1)).toContain("足りません");
          expect(summarizeGame(asked).checkout?.canPay).toBe(false);
        },
      },
      {
        desc: "払えずに確認のまま風呂敷の上に残り、手番も使わない",
        run: ({ asked, tried }) => {
          expect(tried.floor.prompt).toEqual(asked.floor.prompt);
          expect(tried.hero.player.pos).toEqual(asked.hero.player.pos);
          expect(tried.turn).toBe(asked.turn);
          expect(tried.bag.gold).toBe(10);
        },
      },
    ],
  });

  specIt(spec, "back", {
    given: {
      desc: "風呂敷の上で、払っていない物を持っている",
      run: () => holding(80),
    },
    when: {
      desc: "風呂敷の外へ歩いて「戻る」を選ぶ",
      run: (state) => ({ state, back: answer(leave(state), "back") }),
    },
    yields: {
      desc: "確認が消え、払わないまま風呂敷の上に残り、手番も使わない",
      run: ({ state, back }) => {
        expect(back.floor.prompt).toBeUndefined();
        expect(back.hero.player.pos).toEqual(state.hero.player.pos);
        expect(back.turn).toBe(state.turn);
        expect(back.bag.inventory).toEqual([BREAD]);
        expect(back.bag.gold).toBe(80);
      },
    },
  });

  specIt(spec, "dismiss", {
    given: {
      desc: "風呂敷の外へ歩こうとして、店主が確かめている",
      run: () => leave(holding(80)),
    },
    when: {
      desc: "答えずに待つ",
      run: (asked) => ({ asked, waited: advance(asked, { type: "wait" }) }),
    },
    yields: {
      desc: "確認は取り下げられ、待つ手番になる",
      run: ({ asked, waited }) => {
        expect(waited.floor.prompt).toBeUndefined();
        expect(waited.turn).toBe(asked.turn + 1);
        expect(waited.hero.player.pos).toEqual(asked.hero.player.pos);
        expect(waited.bag.inventory).toEqual([BREAD]);
      },
    },
  });

  specIt(spec, "resume", {
    given: {
      desc: "風呂敷の外へ歩こうとして、店主が確かめている",
      run: () => leave(holding(80)),
    },
    when: {
      desc: "保存して読み込み、「払う」を選ぶ",
      run: (asked) => {
        const loaded = deserialize(serialize(asked));
        return { loaded, paid: loaded && answer(loaded, "pay") };
      },
    },
    yields: {
      desc: "確認が残っていて、続きから払って外へ出られる",
      run: ({ loaded, paid }) => {
        expect(loaded?.floor.prompt).toEqual({ dir: "left" });
        expect(paid?.bag.gold).toBe(30);
        expect(paid?.hero.player.pos).toEqual({ x: 2, y: 1 });
      },
    },
  });

  specIt(spec, "steal", {
    given: {
      desc: "風呂敷の上で、お金を持たずに売り物の隣にいる",
      run: () => shopFixture(0),
    },
    when: {
      desc: "売り物を拾い、風呂敷の外へ歩いて「払わずに出る」を選ぶ",
      run: (state) => {
        const out = answer(takeOut(state).asked, "leave");
        return [1, 2].reduce((s) => advance(s, { type: "wait" }), out);
      },
    },
    yields: [
      {
        desc: "店主が怒り、持ち出した物は自分の物になる",
        run: (out: GameState) => {
          expect(out.floor.shop?.angry).toBe(true);
          expect(out.hero.player.pos).toEqual({ x: 2, y: 1 });
          expect(out.bag.inventory.some((i) => i.kind === "bread")).toBe(true);
          expect(out.bag.inventory.every((i) => i.unpaid === undefined)).toBe(
            true,
          );
        },
      },
      {
        desc: "怒った店主が動き出す",
        run: (out: GameState) =>
          expect(out.floor.enemies[0]?.pos.x).toBeLessThan(6),
      },
    ],
  });

  specIt(spec, "sell", {
    given: {
      desc: "風呂敷の上で、自分の物を持っている",
      run: () =>
        shopFixture(0, {
          floor: { items: [] },
          bag: { inventory: [testItem("potion-heal")] },
        }),
    },
    when: {
      desc: "風呂敷に置いてから外へ歩き、「払う」を選ぶ",
      run: (state) => {
        const placed = advance(state, { type: "drop", item: 100 });
        const asked = leave(placed);
        return { placed, asked, sold: answer(asked, "pay") };
      },
    },
    yields: [
      {
        desc: "置いただけではお金を受け取らない",
        run: ({ placed }) => {
          expect(placed.bag.gold).toBe(0);
          expect(placed.floor.items[0]?.selling).toBe(25);
          expect(placed.bag.inventory).toEqual([]);
        },
      },
      {
        desc: "外へ歩こうとすると、店主が買い取り値を言う",
        run: ({ asked }) => {
          expect(asked.floor.prompt).toBeDefined();
          expect(asked.log.at(-1)).toContain("25 ゴールドで買い取");
        },
      },
      {
        desc: "答えると半値のお金を受け取り、置いた物は売り物になる",
        run: ({ sold }) => {
          expect(sold.bag.gold).toBe(25);
          expect(sold.floor.items[0]?.price).toBe(50);
          expect(sold.floor.items[0]?.selling).toBeUndefined();
        },
      },
    ],
  });

  specIt(spec, "sell.outside", {
    given: {
      desc: "店の部屋の、風呂敷の外で自分の物を持っている",
      run: () =>
        shopFixture(0, {
          floor: { items: [] },
          hero: { player: { ...PLAYER, pos: { x: 8, y: 1 } } },
          bag: { inventory: [testItem("potion-heal")] },
        }),
    },
    when: {
      desc: "床に置いて歩く",
      run: (state) =>
        advance(advance(state, { type: "drop", item: 100 }), {
          type: "move",
          dir: "left",
        }),
    },
    yields: {
      desc: "売り物にならず、店主も確かめない",
      run: (next: GameState) => {
        expect(next.floor.items[0]?.selling).toBeUndefined();
        expect(next.floor.items[0]?.price).toBeUndefined();
        expect(next.floor.prompt).toBeUndefined();
        expect(next.hero.player.pos).toEqual({ x: 7, y: 1 });
        expect(next.bag.gold).toBe(0);
      },
    },
  });

  specIt(spec, "warp", {
    given: {
      desc: "払っていない物を持ったまま、歩かずに風呂敷の外に出ている（罠で飛ばされた）",
      run: () =>
        shopFixture(80, {
          floor: { items: [] },
          hero: { player: { ...PLAYER, pos: { x: 8, y: 1 } } },
          bag: { inventory: [BREAD] },
        }),
    },
    when: {
      desc: "1 ターン待つ",
      run: (state) => advance(state, { type: "wait" }),
    },
    yields: {
      desc: "確かめずにその場で代金を払う",
      run: (next: GameState) => {
        expect(next.floor.prompt).toBeUndefined();
        expect(next.bag.gold).toBe(30);
        expect(next.bag.inventory[0]?.unpaid).toBeUndefined();
        expect(next.floor.shop?.angry).toBe(false);
      },
    },
  });
});
