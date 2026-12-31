import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import type { RunResult } from "../run/run.ts";
import { summarize, toMarkdown } from "./report.ts";
import { spec } from "./spec.ts";

const result = (
  outcome: RunResult["outcome"],
  depth: number,
  cause?: string,
): RunResult => ({
  seed: depth,
  outcome,
  depth,
  level: 2,
  turns: 100,
  ...(cause ? { cause } : {}),
  haul: outcome === "cleared" ? { 岩角: 2, 獣の骨: 1 } : { 獣の骨: 1 },
  broke: outcome === "cleared",
  violations: [],
});

const RESULTS = [
  result("cleared", 10),
  result("dead", 3, "オーク"),
  result("dead", 3, "オーク"),
  result("stuck", 5),
];

describe("report", () => {
  specIt(spec, "summary", {
    given: {
      desc: "踏破・倒れた・手詰まりの冒険の結果がある",
      run: () => RESULTS,
    },
    when: { desc: "結果をまとめる", run: (results) => summarize(results) },
    yields: [
      {
        desc: "終わり方ごとの回数が数えられる",
        run: (s) =>
          expect(s).toMatchObject({ runs: 4, cleared: 1, dead: 2, stuck: 1 }),
      },
      {
        desc: "倒れた・手詰まりの階と死因ごとの回数が数えられる",
        run: (s) => {
          expect(s.endDepths).toEqual({ 3: 2, 5: 1 });
          expect(s.causes).toEqual({ オーク: 2 });
        },
      },
    ],
  });

  specIt(spec, "markdown", {
    given: { desc: "まとめた結果がある", run: () => summarize(RESULTS) },
    when: { desc: "Markdown にする", run: (s) => toMarkdown(s) },
    yields: {
      desc: "踏破の割合・持ち帰った素材の合計・部位を壊した回数と、終わった階・死因の表が並ぶ",
      run: (md) => {
        expect(md).toContain("踏破 1（25%）");
        expect(md).toContain("| 3 | 2 | 50% |");
        expect(md).toContain("| オーク | 2 |");
        expect(md).toContain(
          "持ち帰った素材（4 回の合計）: 岩角 ×2、獣の骨 ×4・部位を壊した 1 回",
        );
      },
    },
  });
});
