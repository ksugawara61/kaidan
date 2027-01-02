import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import type { Action } from "#game/action.ts";
import { summarizeGame } from "#game/rules/summary/index.ts";
import { advance, fixture, testItem } from "#game/rules/turn/fixture.ts";
import { step } from "#game/rules/turn/index.ts";
import type { GameState, Item } from "#game/types.ts";
import { spec } from "./spec.ts";

const hitRight: Action = { type: "attack", dir: "right" };
const swingUp: Action = { type: "attack", dir: "up" };
const wait: Action = { type: "wait" };
const use = (item: number): Action => ({ type: "use", item });
/** 5 手研いだことの起きたこと（手が止まったときは count を変える） */
const DONE = { type: "sharpen", count: 5, total: 5 } as const;

const repeat = (state: GameState, action: Action, times: number) =>
  Array.from({ length: times }).reduce<GameState>(
    (s) => advance(s, action),
    state,
  );

/** 装備している id の武器か盾 */
const itemOf = (state: GameState, id: number): Item | undefined =>
  [state.bag.equipment.weapon, state.bag.equipment.shield].find(
    (i) => i?.id === id,
  );

/** 剣（1）と鉄の盾（2）を装備し、砥石（3）を持っている */
const kit = (sword: Partial<Item> = {}, shield: Partial<Item> = {}) => ({
  inventory: [testItem("whetstone", { id: 3 })],
  equipment: {
    weapon: testItem("sword", { id: 1, ...sword }),
    shield: testItem("iron-shield", { id: 2, ...shield }),
  },
});

const OPEN = ["#######", "#.....#", "#..@..#", "#.....#", "#######"];

describe("wear-rules", () => {
  specIt(spec, "weapon.hit", {
    given: {
      desc: "剣士が剣を装備し、隣に体力の多いオークがいる",
      run: () =>
        fixture(["#####", "#@o.#", "#####"], {
          playerHp: 999,
          enemyHp: 999,
          ...kit(),
        }),
    },
    when: {
      desc: "14 回殴り、もう 1 回殴る",
      run: (s) => {
        const before = repeat(s, hitRight, 14);
        return { before, after: advance(before, hitRight) };
      },
    },
    yields: [
      {
        desc: "14 回では剣は傷まない",
        run: ({ before }) =>
          expect(itemOf(before, 1)).toMatchObject({ plus: 0, wear: 14 }),
      },
      {
        desc: "15 回目で剣が 1 傷み（剣-1）、刃がこぼれたことを記録に出す",
        run: ({ after }) => {
          expect(itemOf(after, 1)).toMatchObject({ plus: -1, wear: 0 });
          expect(after.log).toContain("剣の刃がこぼれた。");
        },
      },
    ],
  });

  specIt(spec, "weapon.miss", {
    given: {
      desc: "剣を装備し、周りに敵がいない",
      run: () => fixture(OPEN, kit()),
    },
    when: { desc: "20 回空を切る", run: (s) => repeat(s, swingUp, 20) },
    yields: {
      desc: "当てていないので剣は傷まない",
      run: (next: GameState) => expect(itemOf(next, 1)?.wear ?? 0).toBe(0),
    },
  });

  specIt(spec, "shield.hit", {
    given: {
      desc: "鉄の盾を装備し、隣にネズミがいる",
      run: () => {
        const s = fixture(["#####", "#@r.#", "#####"], kit());
        return {
          ...s,
          hero: {
            ...s.hero,
            player: { ...s.hero.player, hp: 999, maxHp: 999 },
          },
        };
      },
    },
    when: {
      desc: "何度も待って殴られる",
      run: (s) => {
        const states = [s];
        for (let n = 0; n < 80; n++)
          states.push(advance(states.at(-1) ?? s, wait));
        return states;
      },
    },
    yields: [
      {
        desc: "受けた回数で盾が傷み、元の半分（鉄の盾-1）で止まる",
        run: (states) => {
          const last = states.at(-1);
          expect(last && itemOf(last, 2)).toMatchObject({ plus: -1, wear: 0 });
        },
      },
      {
        desc: "へこんだことを記録に出す",
        run: (states) =>
          expect(states.some((t) => t.log.includes("鉄の盾がへこんだ。"))).toBe(
            true,
          ),
      },
    ],
  });

  specIt(spec, "priest.slow", {
    given: {
      desc: "僧侶が短剣を装備し、隣に体力の多いオークがいる",
      run: () =>
        fixture(["#####", "#@o.#", "#####"], {
          playerHp: 999,
          enemyHp: 999,
          progress: { job: "priest" },
          equipment: { weapon: testItem("dagger", { id: 1 }) },
        }),
    },
    when: { desc: "15 回殴る", run: (s) => repeat(s, hitRight, 15) },
    yields: {
      desc: "僧侶は剣士の倍の回数まで傷まないので、短剣はまだ傷まない",
      run: (next: GameState) =>
        expect(itemOf(next, 1)).toMatchObject({ plus: 0, wear: 15 }),
    },
  });

  specIt(spec, "sharpen.done", {
    given: {
      desc: "傷んだ剣と盾、砥石を持ち、周りに敵がいない",
      run: () => fixture(OPEN, kit({ plus: -1, wear: 4 }, { plus: -1 })),
    },
    when: {
      desc: "砥石を使う",
      run: (s) => ({ before: s, after: advance(s, use(3)) }),
    },
    yields: [
      {
        desc: "5 ターンかけて研ぐ",
        run: ({ before, after }) => expect(after.turn - before.turn).toBe(5),
      },
      {
        desc: "剣と盾が元の強さに戻り、砥石はなくなる",
        run: ({ after }) => {
          expect(after.bag.equipment).toEqual({
            weapon: testItem("sword", { id: 1, plus: 0, wear: 0 }),
            shield: testItem("iron-shield", { id: 2, plus: 0, wear: 0 }),
          });
          expect(after.bag.inventory).toEqual([]);
        },
      },
      {
        desc: "研ぎ終えたことを記録に出す",
        run: ({ after }) => {
          expect(after.log).toContain("砥石で研ぎはじめた。");
          expect(after.log.at(-1)).toBe("研ぎ終えた。切れ味が戻った！");
        },
      },
    ],
  });

  specIt(spec, "sharpen.steps", {
    given: {
      desc: "傷んだ剣と盾、砥石を持ち、周りに敵がいない",
      run: () => fixture(OPEN, kit({ plus: -1, wear: 4 }, { plus: -1 })),
    },
    when: {
      desc: "砥石を使う",
      run: (s) => ({ before: s, events: step(s, use(3)).events }),
    },
    yields: [
      {
        desc: "1 手ごとに何手目か（5 手のうち）が並び、それぞれの後に 1 手ずつターンの進んだ区切りが入る",
        run: ({ before, events }) =>
          expect(events.slice(0, -1)).toEqual(
            [1, 2, 3, 4, 5].flatMap((count) => [
              { type: "sharpen", count, total: 5 },
              {
                type: "pause",
                state: expect.objectContaining({
                  turn: before.turn + count - 1,
                }),
              },
            ]),
          ),
      },
      {
        desc: "最後に研ぎ終えたことが並ぶ",
        run: ({ events }) =>
          expect(events.at(-1)).toEqual({ ...DONE, result: "done" }),
      },
    ],
  });

  specIt(spec, "sharpen.near", {
    given: {
      desc: "傷んだ剣と砥石を持ち、隣に敵がいる",
      run: () => fixture(["#####", "#@r.#", "#####"], kit({ plus: -1 })),
    },
    when: {
      desc: "砥石を使う",
      run: (s) => ({ before: s, after: advance(s, use(3)) }),
    },
    yields: {
      desc: "敵の前では研げず、手番も使わず、砥石も残る",
      run: ({ before, after }) => {
        expect(after.turn).toBe(before.turn);
        expect(after.bag.inventory).toEqual(before.bag.inventory);
        expect(after.log.at(-1)).toBe("敵が近くて研げない。");
      },
    },
  });

  specIt(spec, "sharpen.fresh", {
    given: {
      desc: "傷んでいない剣と砥石を持っている",
      run: () => fixture(OPEN, kit()),
    },
    when: {
      desc: "砥石を使う",
      run: (s) => ({ before: s, after: advance(s, use(3)) }),
    },
    yields: {
      desc: "研ぐほど傷んでいないので研がず、手番も使わない",
      run: ({ before, after }) => {
        expect(after.turn).toBe(before.turn);
        expect(after.log.at(-1)).toBe("研ぐほど傷んでいない。");
      },
    },
  });

  specIt(spec, "sharpen.interrupt", {
    given: {
      desc: "傷んだ剣と砥石を持ち、少し離れた所にネズミがいる",
      run: () =>
        fixture(["########", "#@...r.#", "########"], {
          playerHp: 999,
          ...kit({ plus: -1 }),
        }),
    },
    when: {
      desc: "砥石を使う",
      run: (s) => {
        const { state, events } = step(s, use(3));
        return { before: s, after: state, events };
      },
    },
    yields: [
      {
        desc: "ネズミが隣に来た所で研ぐ手が止まる（5 ターンかからない）",
        run: ({ before, after }) => {
          expect(after.turn - before.turn).toBeLessThan(5);
          expect(after.log.at(-1)).toBe("研ぐ手が止まった。");
        },
      },
      {
        desc: "剣は傷んだまま、砥石は残る",
        run: ({ after }) => {
          expect(itemOf(after, 1)?.plus).toBe(-1);
          expect(after.bag.inventory.map((i) => i.kind)).toEqual(["whetstone"]);
        },
      },
      {
        desc: "手が止まったことが、止まった手の数つきで最後に並ぶ",
        run: ({ events }) =>
          expect(events.at(-1)).toEqual({
            ...DONE,
            count: events.filter((e) => e.type === "sharpen").length - 1,
            result: "stopped",
          }),
      },
    ],
  });

  specIt(spec, "sharpen.underfoot", {
    given: {
      desc: "足元に砥石がある",
      run: () => {
        const s = fixture(OPEN);
        return {
          ...s,
          floor: {
            ...s.floor,
            items: [{ pos: s.hero.player.pos, item: testItem("whetstone") }],
          },
        };
      },
    },
    when: {
      desc: "持ち物の画面に出す足元の行を見る",
      run: (s) => summarizeGame(s).underfoot,
    },
    yields: {
      desc: "拾わないと使えないので、動詞が空になる",
      run: (row: ReturnType<typeof summarizeGame>["underfoot"]) =>
        expect(row?.verb).toBe(""),
    },
  });
});
