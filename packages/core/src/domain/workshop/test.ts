import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { EMPTY_STASH, type Stash } from "../../domain/stash/stash.ts";
import { spec } from "./spec.ts";
import { craftGear, summarizeWorkshop, toggleGear } from "./workshop.ts";

const stashWith = (over: Partial<Stash>): Stash => ({
  ...EMPTY_STASH,
  ...over,
});

describe("workshop", () => {
  specIt(spec, "craft", {
    given: {
      desc: "岩角 3 つと獣の骨 2 つがあり、何も作っていない倉庫",
      run: () => stashWith({ materials: { "rock-horn": 3, bone: 2 } }),
    },
    when: {
      desc: "岩角の剣を作る",
      run: (s: Stash) => craftGear(s, "horn-sword"),
    },
    yields: [
      {
        desc: "岩角 1 つが残り、獣の骨はなくなる",
        run: (s: Stash) => expect(s.materials).toEqual({ "rock-horn": 1 }),
      },
      {
        desc: "岩角の剣を持ち、空いていた武器の枠で持ち込む",
        run: (s: Stash) => {
          expect(s.gear).toEqual(["horn-sword"]);
          expect(s.loadout).toEqual({ weapon: "horn-sword" });
        },
      },
    ],
  });

  specIt(spec, "craft.short", {
    given: {
      desc: "岩角 1 つしかない倉庫",
      run: () => stashWith({ materials: { "rock-horn": 1 } }),
    },
    when: {
      desc: "岩角の剣を作る",
      run: (s: Stash) => ({ before: s, after: craftGear(s, "horn-sword") }),
    },
    yields: {
      desc: "素材も装備も変わらない",
      run: ({ before, after }) => expect(after).toBe(before),
    },
  });

  specIt(spec, "craft.again", {
    given: {
      desc: "岩角の剣を作ったあとで、素材がまだ足りている倉庫",
      run: () =>
        craftGear(
          stashWith({ materials: { "rock-horn": 4, bone: 4 } }),
          "horn-sword",
        ),
    },
    when: {
      desc: "岩角の剣をもう一度作る",
      run: (s: Stash) => ({ before: s, after: craftGear(s, "horn-sword") }),
    },
    yields: {
      desc: "同じ装備は 2 つ作らない",
      run: ({ before, after }) => expect(after).toBe(before),
    },
  });

  specIt(spec, "toggle", {
    given: {
      desc: "岩角の剣と灰竜の剣を作り、岩角の剣を持ち込んでいる倉庫",
      run: () =>
        stashWith({
          gear: ["horn-sword", "ash-sword"],
          loadout: { weapon: "horn-sword" },
        }),
    },
    when: {
      desc: "灰竜の剣を選び、続けて灰竜の剣をもう一度選ぶ",
      run: (s: Stash) => {
        const swapped = toggleGear(s, "ash-sword");
        return { swapped, off: toggleGear(swapped, "ash-sword") };
      },
    },
    yields: [
      {
        desc: "武器の枠は灰竜の剣に入れ替わる",
        run: ({ swapped }) =>
          expect(swapped.loadout).toEqual({ weapon: "ash-sword" }),
      },
      {
        desc: "もう一度選ぶと外れて、武器を持ち込まない",
        run: ({ off }) => expect(off.loadout).toEqual({}),
      },
    ],
  });

  specIt(spec, "toggle.unowned", {
    given: { desc: "何も作っていない倉庫", run: () => EMPTY_STASH },
    when: {
      desc: "岩角の盾を選ぶ",
      run: (s: Stash) => toggleGear(s, "horn-shield"),
    },
    yields: {
      desc: "持ち込みは変わらない",
      run: (s: Stash) => expect(s.loadout).toEqual({}),
    },
  });

  specIt(spec, "summary", {
    given: {
      desc: "岩角 2 つと獣の骨 2 つがあり、岩角の盾を作って持ち込んでいる倉庫",
      run: () =>
        stashWith({
          materials: { "rock-horn": 2, bone: 2 },
          gear: ["horn-shield"],
          loadout: { shield: "horn-shield" },
        }),
    },
    when: { desc: "工房の画面に出す形にする", run: summarizeWorkshop },
    yields: [
      {
        desc: "素材が名前と数で並ぶ",
        run: (w) =>
          expect(w.materials.map((m) => `${m.name}${m.count}`)).toEqual([
            "岩角2",
            "獣の骨2",
          ]),
      },
      {
        desc: "岩角の剣は作れる、岩角の盾は持っていて持ち込み中、灰竜の剣は作れない",
        run: (w) => {
          const line = (name: string) => w.gear.find((g) => g.name === name);
          expect(line("岩角の剣")).toMatchObject({
            craftable: true,
            owned: false,
          });
          expect(line("岩角の盾")).toMatchObject({ owned: true, chosen: true });
          expect(line("灰竜の剣")?.craftable).toBe(false);
        },
      },
      {
        desc: "作る素材が文で並ぶ",
        run: (w) => expect(w.gear[0]?.recipe).toBe("岩角 ×2、獣の骨 ×2"),
      },
    ],
  });
});
