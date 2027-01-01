import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { CONDITIONS } from "../../domain/condition/conditions.ts";
import type { Action } from "../../domain/state/action.ts";
import type { GameState } from "../../domain/state/types.ts";
import {
  advance,
  fixture,
  testItem,
  withOver,
} from "../../rules/turn/fixture.ts";
import { spec } from "./spec.ts";

const run = (state: GameState, actions: readonly Action[]) =>
  actions.reduce(advance, state);
const WAIT: Action = { type: "wait" };

describe("condition-rules", () => {
  specIt(spec, "player.sleep", {
    given: {
      desc: "プレイヤーが眠っていて、隣に敵がいる",
      run: () => {
        const s = fixture(["#####", "#@r.#", "#####"], { enemyHp: 5 });
        return {
          ...s,
          hero: {
            ...s.hero,
            player: { ...s.hero.player, conditions: { sleep: 3 } },
          },
        };
      },
    },
    when: {
      desc: "敵のほうへ歩こうとする",
      run: (s) => advance(s, { type: "move", dir: "right" }),
    },
    yields: [
      {
        desc: "何もせずにターンが進み、敵は無傷",
        run: (next) => {
          expect(next.turn).toBe(1);
          expect(next.floor.enemies[0]?.hp).toBe(5);
        },
      },
      {
        desc: "眠りが 1 減る",
        run: (next: GameState) =>
          expect(next.hero.player.conditions).toEqual({ sleep: 2 }),
      },
    ],
  });

  specIt(spec, "player.confused", {
    given: {
      desc: "混乱したプレイヤーが四方を壁に囲まれている",
      run: () => {
        const s = fixture(["###", "#@#", "###"]);
        return {
          ...s,
          hero: {
            ...s.hero,
            player: { ...s.hero.player, conditions: { confused: 3 } },
          },
        };
      },
    },
    when: {
      desc: "歩こうとする",
      run: (s) => advance(s, { type: "move", dir: "up" }),
    },
    yields: {
      desc: "壁によろけても手番を使う",
      run: (next: GameState) => {
        expect(next.turn).toBe(1);
        expect(next.hero.player.pos).toEqual({ x: 1, y: 1 });
      },
    },
  });

  specIt(spec, "player.confused-attack", {
    given: {
      desc: "混乱したプレイヤーが広い部屋にいる",
      run: () => {
        const s = fixture(["#####", "#...#", "#.@.#", "#...#", "#####"]);
        return {
          ...s,
          hero: {
            ...s.hero,
            player: { ...s.hero.player, conditions: { confused: 20 } },
          },
        };
      },
    },
    when: {
      desc: "上を指定して何度も攻撃する",
      run: (s) =>
        Array.from({ length: 8 }).reduce<GameState[]>(
          (states) => [
            ...states,
            advance(states.at(-1) ?? s, { type: "attack", dir: "up" }),
          ],
          [],
        ),
    },
    yields: {
      desc: "攻撃する向きがでたらめになる",
      run: (states: GameState[]) =>
        expect(new Set(states.map((s) => s.hero.facing)).size).toBeGreaterThan(
          1,
        ),
    },
  });

  specIt(spec, "player.fast", {
    given: {
      desc: "プレイヤーが倍速で、離れた所に敵がいる",
      run: () => {
        const s = fixture(["########", "#@....r#", "########"]);
        return {
          ...s,
          hero: {
            ...s.hero,
            player: { ...s.hero.player, conditions: { fast: 5 } },
          },
        };
      },
    },
    when: { desc: "2 ターン待つ", run: (s) => run(s, [WAIT, WAIT]) },
    yields: {
      desc: "敵は 1 回しか近づかない",
      run: (next: GameState) => expect(next.floor.enemies[0]?.pos.x).toBe(5),
    },
  });

  specIt(spec, "enemy.sleep", {
    given: {
      desc: "眠り薬を持ち、向いている方向の離れた所に敵がいる",
      run: () =>
        withOver(
          fixture(["########", "#@....r#", "########"], {
            enemyHp: 30,
            inventory: [
              testItem("potion-sleep", { id: 1 }),
              testItem("arrow", { id: 2, count: 3 }),
            ],
          }),
          {
            hero: {
              facing: "right" as const,
            },
          },
        ),
    },
    when: {
      desc: "眠り薬を投げてから、もう 1 ターン待ち、矢を撃つ",
      run: (s) => {
        const asleep = run(s, [{ type: "throw", item: 1 }, WAIT]);
        return { asleep, shot: advance(asleep, { type: "use", item: 2 }) };
      },
    },
    yields: [
      {
        desc: "敵は眠って動かない",
        run: ({ asleep }) => {
          expect(asleep.floor.enemies[0]?.pos.x).toBe(6);
          expect(asleep.log).toContain(`ネズミは${CONDITIONS.sleep.start}。`);
        },
      },
      {
        desc: "矢で傷つくと目を覚ます",
        run: ({ shot }) =>
          expect(shot.floor.enemies[0]?.conditions?.sleep).toBeUndefined(),
      },
    ],
  });

  specIt(spec, "enemy.tablet", {
    given: {
      desc: "眠りの石板を持ち、見える所に敵が 2 体いる",
      run: () =>
        fixture(["#######", "#@..r.#", "#...r.#", "#######"], {
          inventory: [testItem("tablet-sleep")],
        }),
    },
    when: {
      desc: "石板を読む",
      run: (s) => advance(s, { type: "use", item: 100 }),
    },
    yields: {
      desc: "見えている敵がすべて眠る",
      run: (next: GameState) =>
        expect(
          next.floor.enemies.every((e) => (e.conditions?.sleep ?? 0) > 0),
        ).toBe(true),
    },
  });

  specIt(spec, "drink.haste", {
    given: {
      desc: "速さの薬を持っている",
      run: () =>
        fixture(["####", "#@.#", "####"], {
          inventory: [testItem("potion-haste")],
        }),
    },
    when: { desc: "飲む", run: (s) => advance(s, { type: "use", item: 100 }) },
    yields: {
      desc: "プレイヤーが倍速になる",
      run: (next: GameState) =>
        expect(next.hero.player.conditions?.fast).toBe(
          CONDITIONS.fast.turns - 1,
        ),
    },
  });
});
