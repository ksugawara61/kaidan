import type { GameSummary, Shortcut } from "@kaidan/core";
import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { spec } from "./spec";
import { transformShortcutChoices } from "./transform";

/** Lv 3 の魔法使い（火の玉・吹き飛ばしを覚えている）。矢は撃ち尽くし、杖は持っていない */
const summary = (
  overrides: Partial<GameSummary> = {},
): Pick<GameSummary, "arrows" | "staffs" | "seed" | "skills"> => ({
  seed: 7,
  arrows: NO_ARROWS,
  staffs: [],
  skills: [
    {
      kind: "fireball",
      name: "火の玉",
      pays: "fullness",
      cost: 4,
      description: "向いている方向の敵 1 体を焼く",
      usable: true,
    },
    {
      kind: "gust",
      name: "吹き飛ばし",
      pays: "fullness",
      cost: 8,
      description: "向いている方向の敵を遠くへ飛ばす",
      usable: false,
    },
  ],
  ...overrides,
});

const NO_ARROWS: GameSummary["arrows"] = [
  { kind: "arrow", name: "木の矢", count: 0, item: undefined, usable: false },
];
const OAK: Shortcut = {
  type: "staff",
  appearance: "樫の杖",
  look: "violet-staff",
  run: 7,
};
const CHERRY: Shortcut = {
  ...OAK,
  appearance: "桜の杖",
  look: "crooked-staff",
};

/** 杖 1 種類の行。既定は種類の分からない樫の杖 1 本（id 50） */
const staff = (
  overrides: Partial<GameSummary["staffs"][number]> = {},
): GameSummary["staffs"][number] => ({
  appearance: "樫の杖",
  look: "violet-staff",
  name: "樫の杖",
  known: false,
  held: 1,
  charges: undefined,
  item: 50,
  usable: true,
  ...overrides,
});

describe("dungeon-shortcuts-picker", () => {
  specIt(spec, "picker.choices", {
    given: {
      desc: "Lv 3 の魔法使いが、矢を撃ち尽くし、眠りの杖を 2 本と分からない樫の杖を持っている",
      run: () =>
        summary({
          arrows: NO_ARROWS,
          staffs: [
            staff({
              appearance: "桜の杖",
              look: "crooked-staff",
              name: "眠りの杖",
              known: true,
              held: 2,
              charges: 5,
            }),
            staff(),
          ],
        }) as GameSummary,
    },
    when: {
      desc: "登録の一覧を出す形にする",
      run: (s) => transformShortcutChoices(s),
    },
    yields: [
      {
        desc: "0 本の矢は並ばず、持っている杖が持ち物の順に、覚えた技が払う量と説明つきで並ぶ",
        run: (c) => {
          expect(c.names).toEqual([
            "眠りの杖",
            "樫の杖",
            "火の玉",
            "吹き飛ばし",
          ]);
          expect(c.notes).toEqual([
            "2 本・残り 5 回",
            "残りの回数は振るまで分からない",
            "満腹度 4・向いている方向の敵 1 体を焼く",
            "満腹度 8・向いている方向の敵を遠くへ飛ばす",
          ]);
          expect(c.hint).toBe("");
        },
      },
      {
        desc: "杖はこの冒険のシードと見た目で登録し、分からない杖は回数を出さない",
        run: (c) => expect(c.shortcuts.slice(0, 2)).toEqual([CHERRY, OAK]),
      },
    ],
  });

  specIt(spec, "picker.none", {
    given: {
      desc: "技のない剣士が、矢も杖も持っていない",
      run: () => summary({ arrows: NO_ARROWS, skills: [] }) as GameSummary,
    },
    when: {
      desc: "登録の一覧を出す形にする",
      run: (s: GameSummary) => transformShortcutChoices(s),
    },
    yields: {
      desc: "何も並ばず、矢や杖を見つけると登録できると案内する",
      run: (c: ReturnType<typeof transformShortcutChoices>) => {
        expect(c.shortcuts).toEqual([]);
        expect(c.hint).toBe("矢や杖を見つけると、ここから登録できる。");
      },
    },
  });
});
