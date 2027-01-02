import type { GameSummary, GearSummary } from "@kaidan/core";
import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { spec } from "./spec";
import { transformGear, transformInventory } from "./transform";

/** 地下 4 階・Lv 3 の、画面に出す値 */
const summary = (overrides: Partial<GameSummary> = {}): GameSummary => ({
  job: "swordsman",
  jobName: "剣士",
  skills: [],
  arrows: [],
  staffs: [],
  seed: 1,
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
  equipment: [],
  checkout: undefined,
  ...overrides,
});

/** 持ち物の 1 行の既定値 */
const row = { nameable: false, note: "" } as const;

/** 剣士が装備している剣（強さ 2。15 回で 1 下がり、1 まで下がる） */
const sword = (left: number, power = 2): GearSummary => ({
  slot: "weapon",
  name: "剣",
  power,
  basePower: 2,
  left,
  total: 15,
});

describe("dungeon-inventory", () => {
  specIt(spec, "inventory.selected", {
    given: {
      desc: "剣を装備し、パンと薬を持っている",
      run: () =>
        summary({
          inventory: [
            { ...row, id: 9, name: "パン", verb: "食べる" },
            { ...row, id: 10, name: "回復の薬", verb: "飲む" },
          ],
          equipment: [sword(15)],
        }),
    },
    when: {
      desc: "パンを選んで持ち物の画面に出す形にする",
      run: (s) => transformInventory(s, { selected: 0, labeling: false }),
    },
    yields: [
      {
        desc: "見出しの数は装備を数えず、上限と並ぶ",
        run: (inv) => expect(inv.title).toBe("持ち物 2 / 20"),
      },
      {
        desc: "一覧は道具の名前だけが並ぶ",
        run: (inv) => expect(inv.names).toEqual(["パン", "回復の薬"]),
      },
      {
        desc: "装備の欄に剣が出る",
        run: (inv) =>
          expect(inv.gear).toEqual([
            {
              label: "武器",
              name: "剣",
              power: "攻 2 / 2",
              ratio: 1,
              tone: "good",
              note: "あと 15 / 15 回",
              spent: false,
            },
          ]),
      },
      {
        desc: "選んだパンの動詞が出る",
        run: (inv) =>
          expect(inv).toMatchObject({ selected: 0, verb: "食べる" }),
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

  specIt(spec, "gear.wear", {
    given: {
      desc: "傷んでいない・途中まで傷んだ・下がりきった剣と、傷まない木の盾",
      run: (): GearSummary[] => [
        sword(15),
        sword(3),
        sword(0, 1),
        {
          slot: "shield",
          name: "木の盾",
          power: 1,
          basePower: 1,
          left: 0,
          total: 0,
        },
      ],
    },
    when: {
      desc: "装備の欄に出す形にする",
      run: (gear) => gear.map(transformGear),
    },
    yields: [
      {
        desc: "傷んでいない剣はバーが満タンで緑、残りの回数が出る",
        run: ([fresh]) =>
          expect(fresh).toMatchObject({
            ratio: 1,
            tone: "good",
            note: "あと 15 / 15 回",
          }),
      },
      {
        desc: "途中まで傷んだ剣は残りの割合で、4 分の 1 以下なら赤になる",
        run: ([, low]) =>
          expect(low).toMatchObject({
            ratio: 0.2,
            tone: "danger",
            spent: false,
          }),
      },
      {
        desc: "下がりきった剣はバーが空で、「下がりきった」の字が出る",
        run: ([, , spent]) =>
          expect(spent).toMatchObject({
            power: "攻 1 / 2",
            ratio: 0,
            note: "下がりきった",
            spent: true,
          }),
      },
      {
        desc: "傷まない木の盾は満タンのまま「傷まない」と出る",
        run: ([, , , shield]) =>
          expect(shield).toMatchObject({
            label: "盾",
            power: "防 1 / 1",
            ratio: 1,
            tone: "good",
            note: "傷まない",
            spent: false,
          }),
      },
    ],
  });
  specIt(spec, "inventory.sortable", {
    given: {
      desc: "パンを 1 つだけ持っているときと、パンと薬を持っているとき",
      run: () => {
        const bread = { ...row, id: 9, name: "パン", verb: "食べる" };
        const potion = { ...row, id: 10, name: "回復の薬", verb: "飲む" };
        return {
          one: summary({ inventory: [bread] }),
          two: summary({ inventory: [bread, potion] }),
        };
      },
    },
    when: {
      desc: "持ち物の画面に出す形にする",
      run: ({ one, two }) => ({
        one: transformInventory(one, {}),
        two: transformInventory(two, {}),
      }),
    },
    yields: [
      {
        desc: "1 つだけなら並べ替えのボタンは出ない",
        run: ({ one }) => expect(one.sortable).toBe(false),
      },
      {
        desc: "2 つ以上なら並べ替えのボタンが出る",
        run: ({ two }) => expect(two.sortable).toBe(true),
      },
    ],
  });
});
