import type { GameSummary } from "@kaidan/core";
import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { spec } from "./spec";
import { transformSkills } from "./transform";

/** 満腹度 6 の Lv 3 の魔法使い */
const summary = (): Pick<GameSummary, "jobName" | "fullness" | "skills"> => ({
  jobName: "魔法使い",
  fullness: 6,
  skills: [
    {
      kind: "fireball",
      name: "火の玉",
      cost: 4,
      description: "向いている方向の敵 1 体を焼く",
      usable: true,
    },
    {
      kind: "gust",
      name: "吹き飛ばし",
      cost: 8,
      description: "向いている方向の敵を遠くへ飛ばす",
      usable: false,
    },
  ],
});

describe("dungeon-skills", () => {
  specIt(spec, "skills.list", {
    given: {
      desc: "満腹度 6 の Lv 3 の魔法使い（火の玉と吹き飛ばしを覚えている）",
      run: () => summary() as GameSummary,
    },
    when: {
      desc: "技の画面に出す形にする",
      run: (s) => transformSkills(s),
    },
    yields: [
      {
        desc: "見出しに職業と今の満腹度が出る",
        run: (view) => expect(view.title).toBe("魔法使いの技（満腹度 6）"),
      },
      {
        desc: "技の名前と使う満腹度が覚えた順に並ぶ",
        run: (view) => {
          expect(view.names).toEqual([
            "火の玉（満腹度 4）",
            "吹き飛ばし（満腹度 8）",
          ]);
          expect(view.kinds).toEqual(["fireball", "gust"]);
        },
      },
      {
        desc: "満腹度の足りない吹き飛ばしは使えない",
        run: (view) => expect(view.usable).toEqual([true, false]),
      },
    ],
  });
});
