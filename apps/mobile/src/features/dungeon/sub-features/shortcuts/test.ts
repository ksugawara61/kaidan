import type { GameSummary, Shortcut } from "@kaidan/core";
import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { spec } from "./spec";
import {
  transformAssign,
  transformLiveSlots,
  transformShortcuts,
} from "./transform";

/** 木の矢 7 本を持つ Lv 3 の魔法使い（満腹度 6） */
const summary = (
  overrides: Partial<GameSummary> = {},
): Pick<GameSummary, "arrows" | "staffs" | "seed" | "skills" | "status"> => ({
  status: "playing",
  seed: 7,
  staffs: [],
  arrows: [{ kind: "arrow", name: "木の矢", count: 7, item: 42, usable: true }],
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

const ARROW: Shortcut = { type: "arrow", kind: "arrow" };
const FIREBALL: Shortcut = { type: "skill", skill: "fireball" };
const GUST: Shortcut = { type: "skill", skill: "gust" };
const THUNDER: Shortcut = { type: "skill", skill: "thunder" };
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
const NO_ARROWS: GameSummary["arrows"] = [
  { kind: "arrow", name: "木の矢", count: 0, item: undefined, usable: false },
];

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

/** 振って種類が分かった樫の杖（眠りの杖・残り 4 回） */
const KNOWN = staff({ name: "眠りの杖", known: true, charges: 4 });

const view = (s: Partial<GameSummary>, slots: (Shortcut | undefined)[]) =>
  transformShortcuts(summary(s) as GameSummary, slots);

/** i 番目の枠だけを取り出す */
const slotAt = (v: ReturnType<typeof view>, i: number) => ({
  icon: v.icons[i],
  badge: v.badges[i],
  usable: v.usable[i],
  label: v.labels[i],
  action: v.actions[i],
});

describe("dungeon-shortcuts", () => {
  specIt(spec, "shortcuts.empty", {
    given: { desc: "まだ何も登録していない", run: () => [] },
    when: {
      desc: "3 枠を画面に出す形にする",
      run: (slots: Shortcut[]) => view({}, slots),
    },
    yields: {
      desc: "3 枠とも空（足すの絵）で、押しても行動しない",
      run: (v: ReturnType<typeof view>) => {
        expect(v.icons).toEqual(["plus", "plus", "plus"]);
        expect(v.empty).toEqual([true, true, true]);
        expect(v.actions).toEqual([undefined, undefined, undefined]);
      },
    },
  });

  specIt(spec, "shortcuts.filled", {
    given: {
      desc: "木の矢 7 本を持つ Lv 3 の魔法使い（満腹度 6）が、矢・火の玉・吹き飛ばしを登録している",
      run: () => [ARROW, FIREBALL, GUST],
    },
    when: {
      desc: "3 枠を画面に出す形にする",
      run: (slots: Shortcut[]) => view({}, slots),
    },
    yields: [
      {
        desc: "矢は残りの本数、技は払う満腹度が出る",
        run: (v) => {
          expect(v.icons).toEqual(["shot-arrow", "fireball", "gust"]);
          expect(v.badges).toEqual(["7", "4", "8"]);
          expect(v.pays).toEqual(["arrow", "fullness", "fullness"]);
          expect(v.labels[0]).toBe("木の矢を撃つ（残り 7 本）");
        },
      },
      {
        desc: "矢は向いている方向へ撃ち、火の玉はその技を使う行動になる",
        run: (v) =>
          expect(v.actions.slice(0, 2)).toEqual([
            { type: "use", item: 42 },
            { type: "skill", skill: "fireball" },
          ]),
      },
      {
        desc: "満腹度の足りない吹き飛ばしは暗く、押しても行動しない",
        run: (v) => {
          expect(v.usable).toEqual([true, true, false]);
          expect(v.actions[2]).toBeUndefined();
        },
      },
    ],
  });

  specIt(spec, "shortcuts.out", {
    given: {
      desc: "矢を撃ち尽くした・まだ覚えていない雷を登録している（次の冒険で Lv 1 から）",
      run: () => view({ arrows: NO_ARROWS }, [ARROW, THUNDER]),
    },
    when: { desc: "3 枠を画面に出す形にする", run: (v) => v },
    yields: [
      {
        desc: "矢の枠は残り 0 本で、押しても行動しない",
        run: (v) => {
          expect(v.badges[0]).toBe("0");
          expect([v.usable[0], v.actions[0]]).toEqual([false, undefined]);
        },
      },
      {
        desc: "雷の枠は絵だけ暗く残り、押しても行動しない",
        run: (v) => {
          expect([v.icons[1], v.badges[1], v.empty[1]]).toEqual([
            "thunder",
            "",
            false,
          ]);
          expect([v.usable[1], v.actions[1]]).toEqual([false, undefined]);
        },
      },
    ],
  });

  specIt(spec, "shortcuts.over", {
    given: { desc: "冒険が終わった", run: () => ({ status: "dead" as const }) },
    when: {
      desc: "3 枠を画面に出す形にする",
      run: (s: Partial<GameSummary>) => view(s, [ARROW, FIREBALL]),
    },
    yields: {
      desc: "どの枠も行動しない",
      run: (v: ReturnType<typeof view>) =>
        expect(v.actions).toEqual([undefined, undefined, undefined]),
    },
  });

  specIt(spec, "shortcuts.staff", {
    given: { desc: "種類の分からない樫の杖を登録している", run: () => [OAK] },
    when: {
      desc: "3 枠を画面に出す形にし、振って種類が分かってからもう一度出す",
      run: (slots: Shortcut[]) => ({
        unknown: slotAt(view({ staffs: [staff()] }, slots), 0),
        known: slotAt(view({ staffs: [KNOWN] }, slots), 0),
      }),
    },
    yields: [
      {
        desc: "分からない間は見た目の名前と杖の絵で、回数は ? と出し、押すとその杖を振る",
        run: ({ unknown }) =>
          expect(unknown).toEqual({
            icon: "violet-staff",
            badge: "?",
            usable: true,
            label: "樫の杖を振る（残りの回数は分からない）",
            action: { type: "use", item: 50 },
          }),
      },
      {
        desc: "種類が分かると、同じ枠の名前が種類の名前になり、残りの回数が出る",
        run: ({ known }) =>
          expect(known).toMatchObject({
            badge: "4",
            label: "眠りの杖を振る（残り 4 回）",
          }),
      },
    ],
  });

  specIt(spec, "shortcuts.staff.out", {
    given: {
      desc: "使い切った眠りの杖と、手放した桜の杖を登録している",
      run: () => [{ ...KNOWN, charges: 0, usable: false }],
    },
    when: {
      desc: "3 枠を画面に出す形にする",
      run: (staffs: GameSummary["staffs"]) => view({ staffs }, [OAK, CHERRY]),
    },
    yields: [
      {
        desc: "使い切った杖は 0 回と出て暗く、押しても振らない",
        run: (v: ReturnType<typeof view>) =>
          expect(slotAt(v, 0)).toMatchObject({
            badge: "0",
            usable: false,
            action: undefined,
          }),
      },
      {
        desc: "手放した杖は絵と見た目の名前だけ暗く残り、押しても振らない",
        run: (v: ReturnType<typeof view>) =>
          expect(slotAt(v, 1)).toEqual({
            icon: "crooked-staff",
            badge: "",
            usable: false,
            label: "桜の杖（持っていない）",
            action: undefined,
          }),
      },
    ],
  });

  specIt(spec, "shortcuts.live", {
    given: {
      desc: "矢と、シード 7 の冒険で登録した杖の枠を保存している",
      run: () => [ARROW, OAK],
    },
    when: {
      desc: "シード 7 の冒険（続きから）と、シード 8 の冒険で枠を読む",
      run: (slots: Shortcut[]) => ({
        same: transformLiveSlots(slots, { seed: 7 }),
        next: transformLiveSlots(slots, { seed: 8 }),
      }),
    },
    yields: [
      {
        desc: "同じ冒険では杖の枠が残る",
        run: ({ same }) => expect(same).toEqual([ARROW, OAK]),
      },
      {
        desc: "ほかの冒険では杖の枠だけ空になり、矢の枠は残る",
        run: ({ next }) => expect(next).toEqual([ARROW, undefined]),
      },
    ],
  });

  specIt(spec, "shortcuts.assign", {
    given: {
      desc: "1 枠目に矢、2 枠目に火の玉を登録している",
      run: () => [ARROW, FIREBALL],
    },
    when: {
      desc: "3 枠目に矢を入れる",
      run: (slots: Shortcut[]) => transformAssign(slots, ARROW, { index: 2 }),
    },
    yields: {
      desc: "矢は 3 枠目に移り、1 枠目は空になる（同じ物は 2 枠に並ばない）",
      run: (next: (Shortcut | undefined)[]) =>
        expect(next).toEqual([undefined, FIREBALL, ARROW]),
    },
  });

  specIt(spec, "shortcuts.edit", {
    given: {
      desc: "1 枠目に矢、2 枠目に火の玉を登録し、3 枠目は空",
      run: () => [ARROW, FIREBALL, undefined],
    },
    when: {
      desc: "編集中でないときと、編集中のときに 3 枠を画面に出す形にする",
      run: (slots: (Shortcut | undefined)[]) =>
        [false, true].map((editing) =>
          transformShortcuts(summary() as GameSummary, slots, { editing }),
        ),
    },
    yields: [
      {
        desc: "編集中でなければ、空の 3 枠目だけが押すと登録の一覧を開く",
        run: ([playing]) =>
          expect(playing?.opens).toEqual([false, false, true]),
      },
      {
        desc: "編集中は、どの枠も押すと登録の一覧を開き、矢も火の玉も使わない",
        run: ([, editing]) =>
          expect([editing?.opens, editing?.actions]).toEqual([
            [true, true, true],
            [undefined, undefined, undefined],
          ]),
      },
    ],
  });
});
