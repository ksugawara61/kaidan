import type { GameSummary, Shortcut } from "@kaidan/core";
import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { spec } from "./spec";
import {
  transformAssign,
  transformShortcutChoices,
  transformShortcuts,
} from "./transform";

/** 木の矢 7 本を持つ Lv 3 の魔法使い（満腹度 6） */
const summary = (
  overrides: Partial<GameSummary> = {},
): Pick<GameSummary, "arrows" | "skills" | "status"> => ({
  status: "playing",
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

const view = (s: Partial<GameSummary>, slots: (Shortcut | undefined)[]) =>
  transformShortcuts(summary(s) as GameSummary, slots);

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
      run: () =>
        view(
          {
            arrows: [
              {
                kind: "arrow",
                name: "木の矢",
                count: 0,
                item: undefined,
                usable: false,
              },
            ],
          },
          [ARROW, THUNDER],
        ),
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

  specIt(spec, "shortcuts.choices", {
    given: {
      desc: "Lv 3 の魔法使い（矢を持っていない）",
      run: () =>
        summary({
          arrows: [
            {
              kind: "arrow",
              name: "木の矢",
              count: 0,
              item: undefined,
              usable: false,
            },
          ],
        }) as GameSummary,
    },
    when: {
      desc: "登録の一覧を出す形にする",
      run: (s) => transformShortcutChoices(s),
    },
    yields: {
      desc: "矢の種類（0 本でも）と、覚えた技が払う量と説明つきで並ぶ",
      run: (c: ReturnType<typeof transformShortcutChoices>) => {
        expect(c.shortcuts).toEqual([ARROW, FIREBALL, GUST]);
        expect(c.names).toEqual(["木の矢", "火の玉", "吹き飛ばし"]);
        expect(c.notes).toEqual([
          "残り 0 本",
          "満腹度 4・向いている方向の敵 1 体を焼く",
          "満腹度 8・向いている方向の敵を遠くへ飛ばす",
        ]);
      },
    },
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
});
