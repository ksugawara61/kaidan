import type { GameSummary } from "@kaidan/core";
import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { spec } from "./spec";
import { transformInventory } from "./transform";

/** 地下 4 階・Lv 3 の、画面に出す値 */
const summary = (overrides: Partial<GameSummary> = {}): GameSummary => ({
  job: "swordsman",
  jobName: "剣士",
  skills: [],
  arrows: [],
  dungeonName: "灰の深淵",
  depth: 4,
  goalDepth: 25,
  boss: undefined,
  turn: 120,
  hp: 18,
  maxHp: 28,
  level: 3,
  xp: 12,
  nextXp: 30,
  atk: 6,
  def: 2,
  fullness: 40,
  maxFullness: 100,
  gold: 0,
  conditions: [],
  log: ["レベル 3 に上がった！"],
  status: "playing",
  facing: "down",
  onStairs: false,
  underfoot: undefined,
  inventory: [],
  inventoryLimit: 20,
  checkout: undefined,
  ...overrides,
});

/** 持ち物の 1 行の既定値 */
const row = { equipped: false, nameable: false, note: "" } as const;

describe("dungeon-inventory", () => {
  specIt(spec, "inventory.selected", {
    given: {
      desc: "剣を装備し、パンを持っている",
      run: () =>
        summary({
          inventory: [
            { ...row, id: 7, name: "剣", verb: "外す", equipped: true },
            { ...row, id: 9, name: "パン", verb: "食べる" },
          ],
        }),
    },
    when: {
      desc: "パンを選んで持ち物の画面に出す形にする",
      run: (s) => transformInventory(s, { selected: 1, labeling: false }),
    },
    yields: [
      {
        desc: "見出しに数と上限が出る",
        run: (inv) => expect(inv.title).toBe("持ち物 2 / 20"),
      },
      {
        desc: "名前と装備中かが並ぶ",
        run: (inv) => {
          expect(inv.names).toEqual(["剣", "パン"]);
          expect(inv.equipped).toEqual([true, false]);
        },
      },
      {
        desc: "選んだパンの動詞が出る",
        run: (inv) =>
          expect(inv).toMatchObject({ selected: 1, verb: "食べる" }),
      },
    ],
  });

  specIt(spec, "inventory.label", {
    given: {
      desc: "まだ分からない薬と、パンを持っている",
      run: () =>
        summary({
          inventory: [
            {
              ...row,
              id: 3,
              name: "赤い小瓶（回復？）",
              verb: "飲む",
              nameable: true,
              note: "回復？",
            },
            { ...row, id: 4, name: "パン", verb: "食べる" },
          ],
        }),
    },
    when: {
      desc: "名前を入力しているところで、それぞれを選ぶ",
      run: (s) =>
        [0, 1].map((selected) =>
          transformInventory(s, { selected, labeling: true }),
        ),
    },
    yields: [
      {
        desc: "薬は名前を付けられ、入力欄に今の名前が出る",
        run: ([potion]) =>
          expect(potion).toMatchObject({
            nameable: true,
            labeling: true,
            note: "回復？",
          }),
      },
      {
        desc: "パンは名前を付けられず、入力欄も出ない",
        run: ([, bread]) =>
          expect(bread).toMatchObject({ nameable: false, labeling: false }),
      },
    ],
  });

  specIt(spec, "inventory.gone", {
    given: {
      desc: "選んでいた持ち物を使い切った",
      run: () => summary({ inventory: [] }),
    },
    when: {
      desc: "持ち物の画面に出す形にする",
      run: (s) => transformInventory(s, { selected: 0, labeling: false }),
    },
    yields: {
      desc: "何も選んでいないことになる",
      run: (inv) =>
        expect(inv).toMatchObject({ selected: undefined, verb: undefined }),
    },
  });

  specIt(spec, "inventory.underfoot", {
    given: {
      desc: "パンを持ち、足元に剣が落ちている",
      run: () =>
        summary({
          inventory: [{ ...row, id: 4, name: "パン", verb: "食べる" }],
          underfoot: { ...row, id: 8, name: "剣", verb: "" },
        }),
    },
    when: {
      desc: "足元の剣と、持っているパンをそれぞれ選ぶ",
      run: (s) =>
        [0, 1].map((selected) =>
          transformInventory(s, { selected, labeling: false }),
        ),
    },
    yields: [
      {
        desc: "先頭に足元の剣の行が出て、選ぶと拾うボタンになり、装備はできない",
        run: ([foot]) =>
          expect(foot).toMatchObject({
            title: "持ち物 1 / 20",
            ids: [8, 4],
            names: ["足元：剣", "パン"],
            verb: "",
            place: "pickup",
          }),
      },
      {
        desc: "パンを選ぶと、置く代わりに交換のボタンになる",
        run: ([, bread]) =>
          expect(bread).toMatchObject({ verb: "食べる", place: "swap" }),
      },
    ],
  });
});
