import type { RunRecord } from "@kaidan/core";
import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { spec } from "./spec";
import { transformRecords, transformResult } from "./transform";

/** 地下 7 階でオークに倒れた記録 */
const record = (overrides: Partial<RunRecord> = {}): RunRecord => ({
  seed: 7,
  status: "dead",
  depth: 7,
  turn: 812,
  level: 6,
  gold: 120,
  cause: "オーク",
  items: [],
  endedAt: new Date(2026, 11, 26, 9, 30).getTime(),
  ...overrides,
});

const cleared = record({
  seed: 25,
  status: "cleared",
  depth: 25,
  cause: undefined,
  items: ["パン", "剣+2"],
});

describe("home", () => {
  specIt(spec, "records", {
    given: {
      desc: "倒れた冒険と踏破した冒険の記録がある",
      run: () => [record(), cleared],
    },
    when: {
      desc: "記録の一覧に出す形にする",
      run: (records) => transformRecords(records),
    },
    yields: [
      {
        desc: "倒れた冒険は階と倒した相手が出る",
        run: (view) =>
          expect(view.lines[0]).toBe(
            "12/26　地下 7 階・オークに倒れた・Lv 6・812 ターン",
          ),
      },
      {
        desc: "踏破した冒険は踏破と出る",
        run: (view) => expect(view.lines[1]).toContain("地下 25 階・踏破"),
      },
      {
        desc: "行と同じ並びでシードが並ぶ",
        run: (view) => expect(view.seeds).toEqual([7, 25]),
      },
    ],
  });

  specIt(spec, "result.dead", {
    given: {
      desc: "地下 7 階でオークに倒れ、何も持っていなかった",
      run: () => record(),
    },
    when: {
      desc: "結果の画面に出す形にする",
      run: (r) => transformResult(r),
    },
    yields: [
      {
        desc: "見出しは「力尽きた」",
        run: (view) => expect(view.title).toBe("力尽きた"),
      },
      {
        desc: "階・倒れた理由・持ち物が並ぶ",
        run: (view) =>
          expect(view.lines).toEqual([
            "地下 7 階・Lv 6・812 ターン",
            "オークに倒れた",
            "所持金 120 G",
            "持ち物: なし",
          ]),
      },
    ],
  });

  specIt(spec, "result.cleared", {
    given: { desc: "地下 25 階を踏破した", run: () => cleared },
    when: {
      desc: "結果の画面に出す形にする",
      run: (r) => transformResult(r),
    },
    yields: [
      {
        desc: "見出しは「踏破！」で、倒れた理由は出ない",
        run: (view) => {
          expect(view.title).toBe("踏破！");
          expect(view.lines).toContain("持ち物: パン、剣+2");
          expect(view.lines.some((l) => l.includes("倒れた"))).toBe(false);
        },
      },
    ],
  });
});
