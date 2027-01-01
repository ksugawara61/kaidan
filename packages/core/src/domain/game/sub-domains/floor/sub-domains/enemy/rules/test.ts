import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import type { Action } from "../../../../../action.ts";
import {
  advance,
  fixture,
  testItem,
  withOver,
} from "../../../../../rules/turn/fixture.ts";
import type { GameState } from "../../../../../types.ts";
import { spec } from "./spec.ts";

const WAIT: Action = { type: "wait" };
const waits = (state: GameState, n: number) =>
  Array.from({ length: n }).reduce<GameState>((s) => advance(s, WAIT), state);
const hit = (state: GameState, dir: Action & { type: "attack" }) =>
  advance(state, dir);

describe("ability", () => {
  specIt(spec, "split", {
    given: {
      desc: "隣にゼリーと、封印されたゼリーがいる",
      run: () => {
        const s = fixture(["#######", "#.j@j.#", "#######"], { enemyHp: 30 });
        const [plain, sealed] = s.floor.enemies;
        return {
          ...s,
          floor: {
            ...s.floor,
            enemies: [
              plain,
              sealed && { ...sealed, conditions: { sealed: 30, sleep: 30 } },
            ].filter((e) => e !== undefined),
          },
        };
      },
    },
    when: {
      desc: "それぞれを倒しきれない強さで殴る",
      run: (s) => ({
        plain: hit(s, { type: "attack", dir: "left" }),
        sealed: hit(s, { type: "attack", dir: "right" }),
      }),
    },
    yields: [
      {
        desc: "ゼリーは分裂する",
        run: ({ plain }) => {
          expect(plain.floor.enemies).toHaveLength(3);
          expect(plain.log).toContain("ゼリーが分裂した！");
        },
      },
      {
        desc: "封印されたゼリーは分裂しない",
        run: ({ sealed }) => expect(sealed.floor.enemies).toHaveLength(2),
      },
    ],
  });

  specIt(spec, "steal", {
    given: {
      desc: "パンを持ち、隣にこそ泥がいる",
      run: () =>
        fixture(
          [
            "##########",
            "#@t......#",
            "#........#",
            "#........#",
            "##########",
          ],
          { inventory: [testItem("bread")] },
        ),
    },
    when: {
      desc: "待ってから、逃げたこそ泥を倒す",
      run: (s) => {
        const robbed = advance(s, WAIT);
        const thief = robbed.floor.enemies[0];
        const near = {
          ...robbed,
          floor: {
            ...robbed.floor,
            enemies: thief
              ? [{ ...thief, hp: 1, pos: { x: 2, y: 1 }, energy: 0 }]
              : [],
          },
        };
        return { robbed, beaten: hit(near, { type: "attack", dir: "right" }) };
      },
    },
    yields: [
      {
        desc: "パンを盗まれ、こそ泥は離れた所へ逃げる",
        run: ({ robbed }) => {
          expect(robbed.bag.inventory).toEqual([]);
          expect(robbed.floor.enemies[0]?.carrying?.kind).toBe("bread");
          expect(robbed.floor.enemies[0]?.pos).not.toEqual({ x: 2, y: 1 });
        },
      },
      {
        desc: "倒すとパンを落とす",
        run: ({ beaten }) =>
          expect(beaten.floor.items.map((f) => f.item.kind)).toEqual(["bread"]),
      },
    ],
  });

  specIt(spec, "rust", {
    given: {
      desc: "傷んでいない岩角の剣（強さ 4）を装備し、隣にサビムシがいる",
      run: () =>
        fixture(["#####", "#@u.#", "#####"], {
          playerHp: 999,
          inventory: [testItem("horn-sword")],
          equipment: { weapon: 100 },
        }),
    },
    when: { desc: "何度も待つ", run: (s) => waits(s, 40) },
    yields: {
      desc: "岩角の剣が錆びて、一気に元の半分（-2）まで下がる",
      run: (next: GameState) => {
        expect(next.bag.inventory[0]?.plus).toBe(-2);
        expect(next.log).toContain("岩角の剣が錆びた。");
      },
    },
  });

  specIt(spec, "magic", {
    given: {
      desc: "離れた一直線上に影の術師がいる",
      run: () =>
        fixture(["#########", "#@.....m#", "#########"], { playerHp: 999 }),
    },
    when: { desc: "何度か待つ", run: (s) => waits(s, 3) },
    yields: {
      desc: "離れた所から魔法を撃たれる",
      run: (next: GameState) =>
        expect(next.log.some((l) => l.includes("魔法で"))).toBe(true),
    },
  });

  specIt(spec, "dormant", {
    given: {
      desc: "眠っている眠り蜘蛛から 2 マス離れている",
      run: () => {
        const s = fixture(["#######", "#@.s..#", "#######"]);
        return {
          ...s,
          floor: {
            ...s.floor,
            enemies: s.floor.enemies.map((e) => ({
              ...e,
              conditions: { sleep: 9999 },
            })),
          },
        };
      },
    },
    when: {
      desc: "待ってから、隣へ歩く",
      run: (s) => {
        const waited = advance(s, WAIT);
        return {
          waited,
          near: advance(waited, { type: "move", dir: "right" }),
        };
      },
    },
    yields: [
      {
        desc: "待つ間は眠ったまま動かない",
        run: ({ waited }) => expect(waited.floor.enemies[0]?.pos.x).toBe(3),
      },
      {
        desc: "隣に来ると目を覚ます",
        run: ({ near }) => {
          expect(near.log).toContain("眠り蜘蛛が目を覚ました！");
          expect(near.floor.enemies[0]?.conditions?.sleep).toBeUndefined();
        },
      },
    ],
  });

  specIt(spec, "drain", {
    given: {
      desc: "レベル 3 で、隣に吸い取り霊がいる",
      run: () =>
        withOver(fixture(["#####", "#@w.#", "#####"], { playerHp: 999 }), {
          hero: {
            level: 3,
          },
        }),
    },
    when: { desc: "何度も待つ", run: (s) => waits(s, 40) },
    yields: {
      desc: "レベルが下がる",
      run: (next: GameState) => expect(next.hero.level).toBeLessThan(3),
    },
  });
});
