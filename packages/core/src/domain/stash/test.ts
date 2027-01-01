import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { bankRun, EMPTY_STASH, parseStash, type Stash } from "./index.ts";
import { spec } from "./spec.ts";

const RUN = { seed: 7, endedAt: 1000, materials: { "rock-horn": 2 } };

describe("stash", () => {
  specIt(spec, "bank", {
    given: {
      desc: "岩角 1 つを持っている倉庫",
      run: (): Stash => ({ ...EMPTY_STASH, materials: { "rock-horn": 1 } }),
    },
    when: {
      desc: "岩角 2 つを持ち帰った冒険を足す",
      run: (stash: Stash) => bankRun(stash, RUN),
    },
    yields: [
      {
        desc: "岩角は 3 つになる",
        run: (stash: Stash) =>
          expect(stash.materials).toEqual({ "rock-horn": 3 }),
      },
      {
        desc: "その冒険を足したことを覚える",
        run: (stash: Stash) => expect(stash.banked).toEqual(["7:1000"]),
      },
    ],
  });

  specIt(spec, "bank.twice", {
    given: {
      desc: "ある冒険の素材を足したあとの倉庫",
      run: () => bankRun(EMPTY_STASH, RUN),
    },
    when: {
      desc: "同じ冒険をもう一度足す",
      run: (stash: Stash) => bankRun(stash, RUN),
    },
    yields: {
      desc: "素材は増えない",
      run: (stash: Stash) =>
        expect(stash.materials).toEqual({ "rock-horn": 2 }),
    },
  });

  specIt(spec, "parse.broken", {
    when: {
      desc: "壊れた JSON・ない値・おかしな数の入った JSON を読む",
      run: () => ({
        broken: parseStash("{"),
        missing: parseStash(null),
        odd: parseStash(
          JSON.stringify({
            materials: { "rock-horn": 2, bone: -1, scrap: 1.5 },
            gear: ["horn-sword", "laser-sword"],
            loadout: { weapon: "horn-sword", shield: "ash-shield" },
          }),
        ),
      }),
    },
    yields: [
      {
        desc: "壊れているかないときは空の倉庫",
        run: ({ broken, missing }) => {
          expect(broken).toEqual(EMPTY_STASH);
          expect(missing).toEqual(EMPTY_STASH);
        },
      },
      {
        desc: "おかしな数の素材は捨てる",
        run: ({ odd }) => expect(odd.materials).toEqual({ "rock-horn": 2 }),
      },
      {
        desc: "知らない装備と、作っていない装備の持ち込みは捨てる",
        run: ({ odd }) => {
          expect(odd.gear).toEqual(["horn-sword"]);
          expect(odd.loadout).toEqual({ weapon: "horn-sword" });
        },
      },
    ],
  });
});
