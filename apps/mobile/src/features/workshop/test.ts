import type { GearLine, WorkshopSummary } from "@kaidan/core";
import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { spec } from "./spec";
import { transformWorkshop } from "./transform";

const line = (
  over: Partial<GearLine> & Pick<GearLine, "kind" | "name">,
): GearLine => ({
  slot: "weapon",
  power: 4,
  effect: "効果",
  recipe: "岩角 ×2",
  owned: false,
  craftable: false,
  chosen: false,
  ...over,
});

const SUMMARY: WorkshopSummary = {
  materials: [{ kind: "rock-horn", name: "岩角", count: 2 }],
  gear: [
    line({ kind: "horn-sword", name: "岩角の剣", craftable: true }),
    line({
      kind: "horn-shield",
      name: "岩角の盾",
      slot: "shield",
      owned: true,
      chosen: true,
    }),
    line({ kind: "ash-sword", name: "灰竜の剣", power: 7 }),
    line({ kind: "ash-shield", name: "灰竜の盾", slot: "shield", owned: true }),
  ],
};

describe("workshop", () => {
  specIt(spec, "view", {
    given: {
      desc: "岩角 2 つがあり、岩角の剣は作れて、岩角の盾は持ち込み中、灰竜の剣は作れない",
      run: () => SUMMARY,
    },
    when: { desc: "工房の画面に出す形にする", run: transformWorkshop },
    yields: [
      {
        desc: "素材が「岩角 ×2」の形で並ぶ",
        run: (view) => expect(view.materials).toEqual(["岩角 ×2"]),
      },
      {
        desc: "武器は攻撃、盾は防御の上乗せが出る",
        run: (view) =>
          expect(view.stats).toEqual([
            "攻撃 +4",
            "防御 +4",
            "攻撃 +7",
            "防御 +4",
          ]),
      },
      {
        desc: "持っていない装備は「作る」、持ち込み中は「外す」、持っているだけなら「持っていく」",
        run: (view) =>
          expect(view.buttons).toEqual(["作る", "外す", "作る", "持っていく"]),
      },
      {
        desc: "作れない装備のボタンは押せない",
        run: (view) => expect(view.enabled).toEqual([true, true, false, true]),
      },
    ],
  });

  specIt(spec, "view.empty", {
    given: {
      desc: "素材を何も持ち帰っていない",
      run: (): WorkshopSummary => ({ ...SUMMARY, materials: [] }),
    },
    when: { desc: "工房の画面に出す形にする", run: transformWorkshop },
    yields: {
      desc: "素材の欄に、狩りで集めて持ち帰ると出る",
      run: (view) =>
        expect(view.materials).toEqual(["まだない（狩りで集めて持ち帰る）"]),
    },
  });
});
