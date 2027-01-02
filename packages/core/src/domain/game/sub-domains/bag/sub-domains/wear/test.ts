import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import type { Item } from "#game/types.ts";
import { isDull, rustItem, sharpenItem, wearLeft, wearOnce } from "./index.ts";
import { spec } from "./spec.ts";

const sword: Item = { id: 1, kind: "horn-sword", count: 1, plus: 0 };
const ashSword: Item = { id: 2, kind: "ash-sword", count: 1, plus: 0 };

const useTimes = (item: Item, times: number, every = 15): Item =>
  Array.from({ length: times }).reduce<Item>((i) => wearOnce(i, every), item);

describe("wear", () => {
  specIt(spec, "wear.count", {
    given: {
      desc: "強さ 4 の岩角の剣で、15 回使うと 1 下がる",
      run: () => sword,
    },
    when: {
      desc: "14 回使い、もう 1 回使う",
      run: (item) => {
        const before = useTimes(item, 14);
        return { before, after: wearOnce(before, 15) };
      },
    },
    yields: [
      {
        desc: "14 回では強さは下がらず、使った回数がたまる",
        run: ({ before }) =>
          expect(before).toMatchObject({ plus: 0, wear: 14 }),
      },
      {
        desc: "15 回目で強さが 1 下がり、数え直す",
        run: ({ after }) => expect(after).toMatchObject({ plus: -1, wear: 0 }),
      },
    ],
  });

  specIt(spec, "wear.floor", {
    given: { desc: "強さ 7 の灰竜の剣", run: () => ashSword },
    when: {
      desc: "何度も使って傷める",
      run: (item) => useTimes(item, 200, 10),
    },
    yields: {
      desc: "強さは元の半分（-3）で止まり、それ以上は数えない",
      run: (worn) => expect(worn).toMatchObject({ plus: -3, wear: 0 }),
    },
  });

  specIt(spec, "rust", {
    given: {
      desc: "強さ 4 の岩角の剣が 1 傷んでいる",
      run: () => ({ ...sword, plus: -1 }),
    },
    when: {
      desc: "錆びる",
      run: (item) => ({
        once: rustItem(item),
        twice: rustItem(rustItem(item)),
      }),
    },
    yields: {
      desc: "一気に 2 段下がるが、元の半分より下には下がらない",
      run: ({ once, twice }) => {
        expect(once.plus).toBe(-2);
        expect(twice.plus).toBe(-2);
      },
    },
  });

  specIt(spec, "sharpen", {
    given: {
      desc: "強さが 2 下がり、使った回数もたまった岩角の剣",
      run: () => ({ ...sword, plus: -2, wear: 7 }),
    },
    when: { desc: "研ぐ", run: (item) => ({ item, sharp: sharpenItem(item) }) },
    yields: [
      {
        desc: "強さが元に戻り、回数も数え直す",
        run: ({ sharp }) => expect(sharp).toMatchObject({ plus: 0, wear: 0 }),
      },
      {
        desc: "傷んでいないことになる",
        run: ({ item, sharp }) => {
          expect(isDull(item)).toBe(true);
          expect(isDull(sharp)).toBe(false);
        },
      },
    ],
  });

  specIt(spec, "left", {
    given: {
      desc: "強さ 4 の岩角の剣（下がる幅 2）と強さ 1 の木の盾（下がる幅 0）で、15 回使うと 1 下がる",
      run: () => ({
        shield: { id: 3, kind: "wood-shield", count: 1, plus: 0 } as Item,
      }),
    },
    when: {
      desc: "傷んでいない・1 下がって 5 回使った・下がりきったときの残りを出す",
      run: ({ shield }) => ({
        fresh: wearLeft(sword, 15),
        midway: wearLeft({ ...sword, plus: -1, wear: 5 }, 15),
        spent: wearLeft({ ...sword, plus: -2 }, 15),
        shield: wearLeft(shield, 15),
      }),
    },
    yields: [
      {
        desc: "傷んでいない剣は 30 回のうち 30 回残る",
        run: ({ fresh }) => expect(fresh).toEqual({ left: 30, total: 30 }),
      },
      {
        desc: "途中の剣は下がった段と使った回数の分だけ減る",
        run: ({ midway }) => expect(midway).toEqual({ left: 10, total: 30 }),
      },
      {
        desc: "下がりきった剣は 0 回",
        run: ({ spent }) => expect(spent.left).toBe(0),
      },
      {
        desc: "木の盾は傷まないので、残りも全体も 0",
        run: ({ shield }) => expect(shield).toEqual({ left: 0, total: 0 }),
      },
    ],
  });
});
