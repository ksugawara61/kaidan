import type { BestiaryLine } from "@kaidan/core";
import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { spec } from "./spec";
import { type BestiaryView, transformBestiary } from "./transform";

describe("bestiary", () => {
  specIt(spec, "view", {
    given: {
      desc: "岩角の獣を 3 回倒し、苔の大蛙はまだ倒していない図鑑",
      run: (): BestiaryLine[] => [
        {
          boss: "horned-beast",
          name: "岩角の獣",
          dungeon: "岩角の洞",
          kills: 3,
          largest: { height: 281, weight: 1367 },
          smallest: { height: 212, weight: 590 },
        },
        {
          boss: "moss-toad",
          name: "苔の大蛙",
          dungeon: "水苔の岩屋",
          kills: 0,
        },
      ],
    },
    when: {
      desc: "討伐図鑑の画面に出す形にする",
      run: (lines: BestiaryLine[]) => transformBestiary(lines),
    },
    yields: [
      {
        desc: "倒したボスは名前・回数・最大・最小が出る",
        run: (v: BestiaryView) => {
          expect(v.names[0]).toBe("岩角の獣");
          expect(v.kills[0]).toBe("討伐 3 回");
          expect(v.largest[0]).toBe("最大 2.81 m・1,367 kg");
          expect(v.smallest[0]).toBe("最小 2.12 m・590 kg");
        },
      },
      {
        desc: "倒していないボスは「？？？」で、回数は「まだ倒していない」、最大・最小は空",
        run: (v: BestiaryView) => {
          expect(v.known).toEqual([true, false]);
          expect(v.names[1]).toBe("？？？");
          expect(v.kills[1]).toBe("まだ倒していない");
          expect([v.largest[1], v.smallest[1]]).toEqual(["", ""]);
        },
      },
      {
        desc: "どのボスも、いるダンジョンが出る",
        run: (v: BestiaryView) =>
          expect(v.places).toEqual(["岩角の洞の主", "水苔の岩屋の主"]),
      },
      {
        desc: "倒した種類の数が「1 / 2 種」と出る",
        run: (v: BestiaryView) => expect(v.total).toBe("1 / 2 種"),
      },
    ],
  });
});
