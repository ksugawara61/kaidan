import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { fixture, testItem } from "../turn/fixture.ts";
import { summarizeGame } from "./index.ts";
import { spec } from "./spec.ts";

describe("summary", () => {
  specIt(spec, "armed", {
    given: {
      desc: "剣を装備して階段の上に立っている",
      run: () => {
        const s = fixture(["####", "#@.#", "####"], {
          equipment: { weapon: testItem("sword") },
        });
        const tiles = s.floor.map.tiles.map((t, i) => (i === 5 ? "stairs" : t));
        return { ...s, floor: { ...s.floor, map: { ...s.floor.map, tiles } } };
      },
    },
    when: { desc: "画面に出す値をまとめる", run: (s) => summarizeGame(s) },
    yields: [
      {
        desc: "攻撃力に剣の上乗せが入る",
        run: (summary) => expect(summary.atk).toBe(6),
      },
      {
        desc: "階段の上にいることと、次のレベルに要る経験値が分かる",
        run: (summary) =>
          expect(summary).toMatchObject({ onStairs: true, nextXp: 10 }),
      },
      {
        desc: "装備は持ち物に入らず、装備の欄に今の強さと傷みの残りが出る",
        run: (summary) => {
          expect(summary.inventory).toEqual([]);
          // 剣士は 15 回で 1 下がり、剣（強さ 2）は 1 まで下がる
          expect(summary.equipment).toEqual([
            {
              slot: "weapon",
              name: "剣",
              power: 2,
              basePower: 2,
              left: 15,
              total: 15,
            },
          ]);
        },
      },
    ],
  });

  specIt(spec, "equipment.worn", {
    given: {
      desc: "剣士が 1 下がって 5 回使った岩角の剣と、下がりきった鉄の盾を装備している",
      run: () =>
        fixture(["###", "#@#", "###"], {
          equipment: {
            weapon: testItem("horn-sword", { id: 1, plus: -1, wear: 5 }),
            shield: testItem("iron-shield", { id: 2, plus: -1 }),
          },
        }),
    },
    when: { desc: "画面に出す値をまとめる", run: (s) => summarizeGame(s) },
    yields: [
      {
        desc: "剣は今の強さ 3・元の強さ 4 で、30 回のうち 10 回残る",
        run: ({ equipment: [weapon] }) =>
          expect(weapon).toMatchObject({
            name: "岩角の剣",
            power: 3,
            basePower: 4,
            left: 10,
            total: 30,
          }),
      },
      {
        desc: "盾は残りが 0 になる",
        run: ({ equipment: [, shield] }) =>
          expect(shield).toMatchObject({ power: 1, left: 0, total: 15 }),
      },
    ],
  });
});
