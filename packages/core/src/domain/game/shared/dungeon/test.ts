import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import {
  atLair,
  DUNGEON_TIERS,
  goalDepth,
  summarizeDungeons,
} from "./index.ts";
import { spec } from "./spec.ts";

describe("dungeon", () => {
  specIt(spec, "goal.depth", {
    when: {
      desc: "ダンジョンごとの最下階を見る",
      run: () => ({
        shallow: goalDepth("shallow"),
        moss: goalDepth("moss"),
        frost: goalDepth("frost"),
        deep: goalDepth("deep"),
      }),
    },
    yields: [
      {
        desc: "岩角の洞は地下 5 階",
        run: ({ shallow }) => expect(shallow).toBe(5),
      },
      {
        desc: "水苔の岩屋は地下 7 階",
        run: ({ moss }) => expect(moss).toBe(7),
      },
      {
        desc: "霜の坑道は地下 13 階",
        run: ({ frost }) => expect(frost).toBe(13),
      },
      {
        desc: "灰の深淵は地下 25 階",
        run: ({ deep }) => expect(deep).toBe(25),
      },
    ],
  });

  specIt(spec, "goal.lair", {
    given: { desc: "岩角の洞", run: () => "shallow" as const },
    when: {
      desc: "地下 4 階と 5 階が最下階かを見る",
      run: (dungeon: "shallow") =>
        [4, 5].map((depth) => atLair({ dungeon, depth })),
    },
    yields: {
      desc: "地下 5 階だけが最下階",
      run: (lair: boolean[]) => expect(lair).toEqual([false, true]),
    },
  });

  specIt(spec, "summary.list", {
    when: { desc: "ダンジョンを選ぶ画面の並びを見る", run: summarizeDungeons },
    yields: [
      {
        desc: "岩角の洞、水苔の岩屋、霜の坑道、灰の深淵の順（浅い順）",
        run: (list) =>
          expect(list.map((d) => [d.name, d.depth])).toEqual([
            ["岩角の洞", 5],
            ["水苔の岩屋", 7],
            ["霜の坑道", 13],
            ["灰の深淵", 25],
          ]),
      },
      {
        desc: "岩角の洞と水苔の岩屋は初級、霜の坑道は中級、灰の深淵は上級",
        run: (list) =>
          expect(list.map((d) => d.tier)).toEqual([
            "初級",
            "初級",
            "中級",
            "上級",
          ]),
      },
      {
        desc: "級は初級・中級・上級の順に並ぶ",
        run: (list) => {
          const order = Object.values(DUNGEON_TIERS);
          const ranks = list.map((d) => order.indexOf(d.tier));
          expect(
            ranks.every((r, i) => i === 0 || (ranks[i - 1] ?? r) <= r),
          ).toBe(true);
        },
      },
    ],
  });
});
