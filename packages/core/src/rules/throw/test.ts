import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import type { GameState } from "../../domain/state/types.ts";
import {
  advance,
  fixture,
  testItem,
  withOver,
} from "../../rules/turn/fixture.ts";
import { spec } from "./spec.ts";

const use = (item: number) => ({ type: "use", item }) as const;

describe("throw", () => {
  specIt(spec, "throw.hit", {
    given: {
      desc: "向いている方向の離れた所に敵がいる",
      run: () =>
        withOver(
          fixture(["#######", "#@...o#", "#######"], {
            enemyHp: 10,
            inventory: [testItem("bread")],
          }),
          {
            hero: {
              facing: "right" as const,
            },
          },
        ),
    },
    when: {
      desc: "パンを投げる",
      run: (s) => advance(s, { type: "throw", item: 100 }),
    },
    yields: [
      {
        desc: "敵がダメージを受ける",
        run: (next) => expect(next.floor.enemies[0]?.hp).toBe(8),
      },
      {
        desc: "パンはなくなる",
        run: (next: GameState) => {
          expect(next.bag.inventory).toEqual([]);
          expect(next.floor.items).toEqual([]);
        },
      },
    ],
  });

  specIt(spec, "throw.miss", {
    given: {
      desc: "向いている方向に敵がおらず、先に壁がある",
      run: () =>
        withOver(
          fixture(["######", "#@...#", "######"], {
            inventory: [testItem("bread")],
          }),
          {
            hero: {
              facing: "right" as const,
            },
          },
        ),
    },
    when: {
      desc: "パンを投げる",
      run: (s) => advance(s, { type: "throw", item: 100 }),
    },
    yields: {
      desc: "パンが壁の手前に落ちる",
      run: (next: GameState) =>
        expect(next.floor.items.map((f) => f.pos)).toEqual([{ x: 4, y: 1 }]),
    },
  });

  specIt(spec, "shoot.arrow", {
    given: {
      desc: "矢の束を持ち、向いている方向に敵がいる",
      run: () =>
        withOver(
          fixture(["#######", "#@...o#", "#######"], {
            enemyHp: 30,
            inventory: [testItem("arrow", { count: 5 })],
          }),
          {
            hero: {
              facing: "right" as const,
            },
          },
        ),
    },
    when: { desc: "矢を使う", run: (s) => advance(s, use(100)) },
    yields: [
      {
        desc: "敵がダメージを受ける",
        run: (next: GameState) =>
          expect(next.floor.enemies[0]?.hp).toBeLessThan(30),
      },
      {
        desc: "束が 1 本減る",
        run: (next: GameState) => expect(next.bag.inventory[0]?.count).toBe(4),
      },
    ],
  });
});
