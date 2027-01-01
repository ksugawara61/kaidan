import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { CONDITIONS } from "../../domain/condition/conditions.ts";
import type { GameState } from "../../domain/state/types.ts";
import {
  fixture,
  testItem,
  testKnowledge,
  advance,
} from "../../rules/turn/fixture.ts";
import { spec } from "./spec.ts";

const zap = (s: GameState, item = 100) => advance(s, { type: "use", item });
const right = (s: GameState): GameState => ({
  ...s,
  hero: { ...s.hero, facing: "right" },
});

describe("staff", () => {
  specIt(spec, "zap.sleep", {
    given: {
      desc: "まだ分からない眠りの杖（残り 3 回）を持ち、向いている方向の離れた所に敵がいる",
      run: () =>
        right(
          fixture(["#######", "#@...r#", "#######"], {
            inventory: [testItem("staff-sleep", { count: 3 })],
            knowledge: testKnowledge(false),
          }),
        ),
    },
    when: { desc: "杖を振る", run: (s) => zap(s) },
    yields: [
      {
        desc: "敵が眠る",
        run: (next) => {
          expect(next.floor.enemies[0]?.pos.x).toBe(5);
          expect(next.log).toContain(`ネズミは${CONDITIONS.sleep.start}。`);
        },
      },
      {
        desc: "残りが 2 回になり、眠りの杖だと分かる",
        run: (next: GameState) => {
          expect(next.bag.inventory[0]?.count).toBe(2);
          expect(next.knowledge.identified).toContain("staff-sleep");
        },
      },
    ],
  });

  specIt(spec, "zap.knock", {
    given: {
      desc: "吹き飛ばしの杖を持ち、隣に敵がいて、その先 3 マスで壁",
      run: () =>
        right(
          fixture(["#######", "#@o...#", "#######"], {
            enemyHp: 20,
            inventory: [testItem("staff-knock", { count: 2 })],
          }),
        ),
    },
    when: { desc: "杖を振る", run: (s) => zap(s) },
    yields: {
      desc: "敵は壁の手前まで飛ばされてダメージを受ける",
      run: (next: GameState) => {
        expect(next.floor.enemies[0]?.hp).toBe(15);
        // 飛ばされたあと 1 歩近づく
        expect(next.floor.enemies[0]?.pos.x).toBe(4);
      },
    },
  });

  specIt(spec, "zap.empty", {
    given: {
      desc: "回数の残っていないいかずちの杖を持ち、向いている方向に敵がいる",
      run: () =>
        right(
          fixture(["#######", "#@..r.#", "#######"], {
            inventory: [testItem("staff-bolt", { count: 0 })],
          }),
        ),
    },
    when: { desc: "杖を振る", run: (s) => zap(s) },
    yields: [
      {
        desc: "何も起きず、敵は無傷",
        run: (next) => {
          expect(next.floor.enemies[0]?.hp).toBe(3);
          expect(next.log).toContain("何も起きなかった。");
        },
      },
      {
        desc: "手番は使う",
        run: (next: GameState) => expect(next.turn).toBe(1),
      },
    ],
  });
});
