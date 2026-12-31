import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import {
  dropOf,
  dropRoll,
  formatMaterials,
  halveMaterials,
  RARE_DROP_PERCENT,
} from "./materials.ts";
import { spec } from "./spec.ts";

describe("material", () => {
  specIt(spec, "drop.boss", {
    when: {
      desc: "ボスが倒れたときに落とす素材を見る",
      run: () => ({
        beast: dropOf("horned-beast", 1, 1),
        dragon: dropOf("ash-dragon", 1, 1),
      }),
    },
    yields: [
      {
        desc: "岩角の獣は岩角 2 つと獣の毛皮 2 つ",
        run: ({ beast }) =>
          expect(beast).toEqual({ "rock-horn": 2, "beast-hide": 2 }),
      },
      {
        desc: "灰の竜は灰竜の鱗 3 つと灰竜の牙 1 つ",
        run: ({ dragon }) =>
          expect(dragon).toEqual({ "ash-scale": 3, "ash-fang": 1 }),
      },
    ],
  });

  specIt(spec, "drop.rare", {
    when: {
      desc: "道中の敵が倒れたときに落とす素材を見る",
      // シード 2 の id 1 は当たり（0）、シード 1 の id 1 は外れ（51）
      run: () => ({
        hit: dropOf("rat", 2, 1),
        again: dropOf("rat", 2, 1),
        miss: dropOf("rat", 1, 1),
        keeper: dropOf("shopkeeper", 2, 1),
      }),
    },
    yields: [
      {
        desc: "当たりの数が出たときだけ 1 つ落とす",
        run: ({ hit, miss }) => {
          expect(hit).toEqual({ bone: 1 });
          expect(miss).toEqual({});
        },
      },
      {
        desc: "同じシードと id なら何度見ても同じ",
        run: ({ hit, again }) => expect(again).toEqual(hit),
      },
      {
        desc: "素材を持たない敵（店主）は何も落とさない",
        run: ({ keeper }) => expect(keeper).toEqual({}),
      },
    ],
  });

  specIt(spec, "drop.rate", {
    when: {
      desc: "たくさんのシードで道中の敵が落とすかを数える",
      run: () =>
        Array.from({ length: 5000 }, (_, s) => dropRoll(s, s % 40)).filter(
          (n) => n < RARE_DROP_PERCENT,
        ).length / 5000,
    },
    yields: {
      desc: "おおよそ RARE_DROP_PERCENT の割合で落とす",
      run: (rate: number) =>
        expect(Math.abs(rate * 100 - RARE_DROP_PERCENT)).toBeLessThan(2),
    },
  });

  specIt(spec, "halve", {
    given: {
      desc: "岩角 3 つと獣の骨 1 つ",
      run: () => ({ "rock-horn": 3, bone: 1 }),
    },
    when: { desc: "倒れたときに持ち帰れる分にする", run: halveMaterials },
    yields: {
      desc: "岩角 1 つだけになる（半分を切り捨て、0 は省く）",
      run: (half) => expect(half).toEqual({ "rock-horn": 1 }),
    },
  });

  specIt(spec, "format", {
    given: {
      desc: "獣の骨 1 つと岩角 2 つ",
      run: () => ({ bone: 1, "rock-horn": 2 }),
    },
    when: { desc: "文にする", run: formatMaterials },
    yields: {
      desc: "決まった順（岩角が先）で「岩角 ×2、獣の骨 ×1」になる",
      run: (text) => expect(text).toBe("岩角 ×2、獣の骨 ×1"),
    },
  });
});
