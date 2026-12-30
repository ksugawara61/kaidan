import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { displayName } from "../../domain/knowledge/knowledge.ts";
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

  specIt(spec, "priest.curse", {
    given: {
      desc: "僧侶が、+値の分からない呪われた剣を持っている",
      run: () => {
        const s = fixture(ROOM, {
          inventory: [
            testItem("sword", { plus: -2, cursed: true, known: false }),
          ],
          progress: { job: "priest" },
        });
        return { ...s, knowledge: { ...s.knowledge, seesCurses: true } };
      },
    },
    when: {
      desc: "持ち物の名前を見てから、装備して外す",
      run: (s) => ({
        name: s.inventory.map((i) => displayName(s.knowledge, i)),
        off: run(s, [use(100), use(100)]),
      }),
    },
    yields: [
      {
        desc: "装備する前から呪われていると分かる（+値は分からない）",
        run: ({ name }) => expect(name).toEqual(["剣（呪）"]),
      },
      {
        desc: "呪われていても外せる",
        run: ({ off }) => {
          expect(off.equipment.weapon).toBeUndefined();
          expect(off.log).toContain("剣-2（呪）を外した。");
        },
      },
    ],
  });

  specIt(spec, "equip.cursed", {
    given: {
      desc: "呪われた剣を持っている",
      run: () =>
        fixture(ROOM, {
          inventory: [
            testItem("sword", { plus: -2, cursed: true, known: false }),
          ],
        }),
    },
    when: {
      desc: "装備してから外そうとし、置こうとし、投げようとする",
      run: (s) => {
        const worn = advance(s, use(100));
        const tried = run(worn, [
          use(100),
          { type: "drop", item: 100 },
          { type: "throw", item: 100 },
        ]);
        return { worn, tried };
      },
    },
    yields: [
      {
        desc: "装備すると +値が分かり、呪われていると記録に出る",
        run: ({ worn }) => {
          expect(worn.inventory[0]?.known).toBe(true);
          expect(worn.log).toContain("呪われている！");
        },
      },
      {
        desc: "外せず、置けず、投げられない",
        run: ({ tried }) => {
          expect(tried.equipment.weapon).toBe(100);
          expect(tried.inventory).toHaveLength(1);
          expect(tried.log).toContain("剣-2（呪）は呪われていて外せない！");
        },
      },
    ],
  });

  specIt(spec, "tablet.identify", {
    given: {
      desc: "+値の分からない剣と識別の石板を持っている",
      run: () =>
        fixture(ROOM, {
          inventory: [
            testItem("sword", { id: 1, plus: 2, known: false }),
            testItem("tablet-identify", { id: 2 }),
          ],
        }),
    },
    when: { desc: "石板を読む", run: (s) => advance(s, use(2)) },
    yields: {
      desc: "剣の +値が分かる",
      run: (next: GameState) => {
        expect(next.inventory).toEqual([
          testItem("sword", { id: 1, plus: 2, known: true }),
        ]);
        expect(next.log).toContain("剣は剣+2だった。");
      },
    },
  });

  specIt(spec, "tablet.purify", {
    given: {
      desc: "呪われた剣を装備し、お祓いの石板を持っている",
      run: () =>
        fixture(ROOM, {
          inventory: [
            testItem("sword", { id: 1, plus: -1, cursed: true, known: true }),
            testItem("tablet-purify", { id: 2 }),
          ],
          equipment: { weapon: 1 },
        }),
    },
    when: {
      desc: "石板を読んでから剣を外す",
      run: (s) => run(s, [use(2), use(1)]),
    },
    yields: {
      desc: "呪いが解けて外せる",
      run: (next: GameState) => {
        expect(next.inventory[0]?.cursed).toBe(false);
        expect(next.equipment.weapon).toBeUndefined();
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
          expect(next.player.hp).toBe(15);
          expect(next.player.atk).toBe(3);
        },
      },
      {
        desc: "満腹度が 40 減る",
        run: (next: GameState) => expect(next.fullness).toBe(60),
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
