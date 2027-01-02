import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import type { GameState } from "#game/types.ts";
import { fixture, testItem, advance } from "../turn/fixture.ts";
import { spec } from "./spec.ts";

const hit = { type: "attack", dir: "right" } as const;
const use = (item: number) => ({ type: "use", item }) as const;

describe("use", () => {
  specIt(spec, "use.food", {
    given: {
      desc: "お腹が減っていて、パンを持っている",
      run: () =>
        fixture(["###", "#@#", "###"], {
          fullness: 30,
          inventory: [testItem("bread")],
        }),
    },
    when: { desc: "パンを使う", run: (s) => advance(s, use(100)) },
    yields: [
      {
        desc: "満腹度が戻る",
        run: (next) => expect(next.hero.fullness).toBe(80),
      },
      {
        desc: "パンがなくなる",
        run: (next) => expect(next.bag.inventory).toEqual([]),
      },
      { desc: "ターンが進む", run: (next) => expect(next.turn).toBe(1) },
    ],
  });

  specIt(spec, "use.potion", {
    given: {
      desc: "体力が減っていて、回復の薬と命の薬を持っている",
      run: () =>
        fixture(["###", "#@#", "###"], {
          playerHp: 5,
          inventory: [
            testItem("potion-heal", { id: 1 }),
            testItem("potion-life", { id: 2 }),
          ],
        }),
    },
    when: {
      desc: "順に飲む",
      run: (s) =>
        [advance(s, use(1)), advance(advance(s, use(1)), use(2))] as const,
    },
    yields: [
      {
        desc: "体力が戻る",
        run: ([healed]) => expect(healed.hero.player.hp).toBe(20),
      },
      {
        desc: "命の薬で最大の体力も伸びる",
        run: ([, both]) =>
          expect(both.hero.player).toMatchObject({ hp: 25, maxHp: 25 }),
      },
    ],
  });

  specIt(spec, "use.blast", {
    given: {
      desc: "見えている所に敵が 2 体いて、雷の石板を持っている",
      run: () =>
        fixture(["#######", "#@..r.#", "#...r.#", "#######"], {
          enemyHp: 30,
          inventory: [testItem("tablet-blast")],
        }),
    },
    when: { desc: "雷の石板を読む", run: (s) => advance(s, use(100)) },
    yields: {
      desc: "見えている敵がみなダメージを受ける",
      run: (next: GameState) =>
        expect(next.floor.enemies.map((e) => e.hp)).toEqual([20, 20]),
    },
  });

  specIt(spec, "use.map", {
    given: {
      desc: "階のほとんどを見ていない",
      run: () => {
        const s = fixture(["#####", "#@#.#", "#####"], {
          inventory: [testItem("tablet-map")],
        });
        return {
          ...s,
          floor: { ...s.floor, explored: s.floor.explored.map(() => false) },
        };
      },
    },
    when: { desc: "地図の石板を読む", run: (s) => advance(s, use(100)) },
    yields: {
      desc: "階全体を見たことになる",
      run: (next: GameState) =>
        expect(next.floor.explored.every(Boolean)).toBe(true),
    },
  });

  specIt(spec, "equip.weapon", {
    given: {
      desc: "隣に敵がいる",
      run: () => fixture(["#####", "#@o.#", "#####"], { enemyHp: 50 }),
    },
    when: {
      desc: "素手と、岩角の剣を装備したときに殴る",
      run: (s) =>
        [
          advance(s, hit),
          advance(
            {
              ...s,
              bag: { ...s.bag, equipment: { weapon: testItem("horn-sword") } },
            },
            hit,
          ),
        ] as const,
    },
    yields: {
      desc: "岩角の剣は素手より大きなダメージを与える",
      // 素手は攻撃 4 − 防御 2 ± 1、岩角の剣は 4 + 4 − 2 ± 1
      run: ([bare, armed]: readonly [GameState, GameState]) => {
        expect(50 - (bare.floor.enemies[0]?.hp ?? 0)).toBeLessThanOrEqual(3);
        expect(50 - (armed.floor.enemies[0]?.hp ?? 0)).toBeGreaterThanOrEqual(
          5,
        );
      },
    },
  });

  specIt(spec, "equip.fixed", {
    given: {
      desc: "盾を装備している",
      run: () =>
        fixture(["###", "#@#", "###"], {
          equipment: { shield: testItem("wood-shield") },
        }),
    },
    when: {
      desc: "その盾を使う・投げる",
      run: (s) => ({
        before: s,
        after: [advance(s, use(100)), advance(s, { type: "throw", item: 100 })],
      }),
    },
    yields: {
      desc: "どちらもできず、盾は装備したままで手番も使わない",
      run: ({ before, after }) => {
        for (const next of after) {
          expect(next.bag.equipment).toEqual(before.bag.equipment);
          expect(next.turn).toBe(before.turn);
        }
      },
    },
  });
});
