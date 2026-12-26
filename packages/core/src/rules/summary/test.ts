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
        const tiles = s.map.tiles.map((t, i) => (i === 5 ? "stairs" : t));
        return { ...s, map: { ...s.map, tiles } };
      },
    },
    when: { desc: "画面に出す値をまとめる", run: (s) => summarizeGame(s) },
    yields: [
      {
        desc: "攻撃力に剣の上乗せが入る",
        run: (summary) => expect(summary.atk).toBe(8),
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
});
