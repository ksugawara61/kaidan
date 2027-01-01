import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import type { Action } from "../../domain/state/action.ts";
import type { GameState } from "../../domain/state/types.ts";
import {
  fixture,
  testItem,
  testKnowledge,
  advance,
} from "../../rules/turn/fixture.ts";
import { spec } from "./spec.ts";

const ROOM = ["#####", "#@..#", "#####"];
const use = (item: number): Action => ({ type: "use", item });
const run = (state: GameState, actions: readonly Action[]) =>
  actions.reduce(advance, state);

describe("identify", () => {
  specIt(spec, "use.unknown", {
    given: {
      desc: "まだ分からない回復の薬を持っている",
      run: () =>
        fixture(ROOM, {
          playerHp: 5,
          inventory: [testItem("potion-heal")],
          knowledge: testKnowledge(false),
        }),
    },
    when: {
      desc: "飲む",
      run: (s) => ({ s, next: advance(s, use(100)) }),
    },
    yields: [
      {
        desc: "記録には見た目の名前で出る",
        run: ({ s, next }) =>
          expect(next.log).toContain(
            `${s.knowledge.appearances["potion-heal"]?.name}を飲んだ。`,
          ),
      },
      {
        desc: "回復の薬だと分かる",
        run: ({ next }) => {
          expect(next.knowledge.identified).toEqual(["potion-heal"]);
          expect(next.log).toContain("回復の薬だった。");
        },
      },
    ],
  });

  specIt(spec, "tablet.identify", {
    given: {
      desc: "まだ分からない回復の薬と鑑定の石板を持っている",
      run: () => ({
        ...fixture(ROOM, {
          inventory: [
            testItem("potion-heal", { id: 1 }),
            testItem("tablet-identify", { id: 2 }),
          ],
        }),
        knowledge: {
          ...testKnowledge(false),
          identified: ["tablet-identify" as const],
        },
      }),
    },
    when: { desc: "石板を読む", run: (s) => advance(s, use(2)) },
    yields: {
      desc: "薬が回復の薬だと分かる",
      run: (next: GameState) => {
        expect(next.knowledge.identified).toContain("potion-heal");
        expect(next.log.at(-1)).toMatch(/は回復の薬だった。$/);
      },
    },
  });

  specIt(spec, "bad.effects", {
    given: {
      desc: "毒の薬と空腹の石板を持っている",
      run: () =>
        fixture(ROOM, {
          inventory: [
            testItem("potion-poison", { id: 1 }),
            testItem("tablet-hunger", { id: 2 }),
          ],
        }),
    },
    when: { desc: "どちらも使う", run: (s) => run(s, [use(1), use(2)]) },
    yields: [
      {
        desc: "毒で体力が 5・攻撃が 1 減る",
        run: (next) => {
          expect(next.hero.player.hp).toBe(15);
          expect(next.hero.player.atk).toBe(3);
        },
      },
      {
        desc: "満腹度が 40 減る",
        run: (next: GameState) => expect(next.hero.fullness).toBe(60),
      },
    ],
  });

  specIt(spec, "label", {
    given: {
      desc: "まだ分からない薬を持っている",
      run: () =>
        fixture(ROOM, {
          inventory: [testItem("potion-heal")],
          knowledge: testKnowledge(false),
        }),
    },
    when: {
      desc: "名前を付ける",
      run: (s) => advance(s, { type: "label", item: 100, text: " 回復？ " }),
    },
    yields: [
      {
        desc: "その種類に名前が付く",
        run: (next) =>
          expect(next.knowledge.notes).toEqual({ "potion-heal": "回復？" }),
      },
      {
        desc: "ターンは進まない",
        run: (next: GameState) => expect(next.turn).toBe(0),
      },
    ],
  });
});
