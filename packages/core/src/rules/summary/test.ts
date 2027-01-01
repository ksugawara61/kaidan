import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { fixture, testItem } from "../../rules/turn/fixture.ts";
import { spec } from "./spec.ts";
import { summarizeGame } from "./summary.ts";

describe("summary", () => {
  specIt(spec, "armed", {
    given: {
      desc: "剣を装備して階段の上に立っている",
      run: () => {
        const s = fixture(["####", "#@.#", "####"], {
          inventory: [testItem("sword")],
          equipment: { weapon: 100 },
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
        desc: "持ち物は名前と動詞にまとまる",
        run: (summary) =>
          expect(summary.inventory).toEqual([
            {
              id: 100,
              name: "剣",
              verb: "外す",
              equipped: true,
              nameable: false,
              note: "",
            },
          ]),
      },
    ],
  });

  specIt(spec, "arrows", {
    given: {
      desc: "木の矢 7 本の束を持っている（もう 1 束は店で拾って払っていない場合も）",
      run: () =>
        fixture(["###", "#@#", "###"], {
          inventory: [{ ...testItem("arrow"), count: 7 }],
        }),
    },
    when: { desc: "画面に出す値をまとめる", run: (s) => s },
    yields: [
      {
        desc: "矢の種類ごとに名前・本数・撃つときの持ち物が分かり、撃てる",
        run: (s) =>
          expect(summarizeGame(s).arrows).toEqual([
            {
              kind: "arrow",
              name: "木の矢",
              count: 7,
              item: 100,
              usable: true,
            },
          ]),
      },
      {
        desc: "払っていない束は撃てない",
        run: (s) => {
          const unpaid = { ...testItem("arrow"), count: 7, unpaid: 21 };
          const [arrow] = summarizeGame({
            ...s,
            bag: { ...s.bag, inventory: [unpaid] },
          }).arrows;
          expect(arrow?.usable).toBe(false);
        },
      },
      {
        desc: "持っていなければ 0 本で、撃てない",
        run: (s) =>
          expect(
            summarizeGame({ ...s, bag: { ...s.bag, inventory: [] } }).arrows,
          ).toEqual([
            {
              kind: "arrow",
              name: "木の矢",
              count: 0,
              item: undefined,
              usable: false,
            },
          ]),
      },
    ],
  });
});
