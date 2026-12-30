import type { JobSummary, RunRecord } from "@kaidan/core";
import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { spec } from "./spec";
import { transformJobs, transformRecords, transformResult } from "./transform";

/** 職業を選ぶ画面の並び（core の summarizeJobs と同じ形） */
const JOBS: JobSummary[] = [
  { job: "swordsman", name: "剣士", description: "殴って進む", skills: [] },
  {
    job: "mage",
    name: "魔法使い",
    description: "満腹度で呪文を唱える",
    skills: ["火の玉（Lv 1）", "雷（Lv 8）"],
  },
];

/** 地下 7 階でオークに倒れた記録（職業が入る前の記録なので job がない） */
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
  job: "mage",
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
      run: (records) => transformRecords(records, JOBS),
    },
    yields: [
      {
        desc: "倒れた冒険は職業・階・倒した相手が出る（職業のない古い記録は剣士）",
        run: (view) =>
          expect(view.lines[0]).toBe(
            "12/26　剣士・地下 7 階・オークに倒れた・Lv 6・812 ターン",
          ),
      },
      {
        desc: "踏破した冒険は職業と踏破が出る",
        run: (view) =>
          expect(view.lines[1]).toContain("魔法使い・地下 25 階・踏破"),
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
      run: (r) => transformResult(r, JOBS),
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
            "剣士・地下 7 階・Lv 6・812 ターン",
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
      run: (r) => transformResult(r, JOBS),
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

  specIt(spec, "jobs", {
    given: { desc: "剣士と魔法使い", run: () => JOBS },
    when: {
      desc: "職業を選ぶ画面に出す形にする",
      run: (jobs) => transformJobs(jobs),
    },
    yields: [
      {
        desc: "職業と名前が同じ並びで並ぶ",
        run: (view) => {
          expect(view.jobs).toEqual(["swordsman", "mage"]);
          expect(view.names).toEqual(["剣士", "魔法使い"]);
        },
      },
      {
        desc: "技のある職業は説明の次の行に技が並ぶ",
        run: (view) =>
          expect(view.lines).toEqual([
            "殴って進む",
            "満腹度で呪文を唱える\n技: 火の玉（Lv 1）・雷（Lv 8）",
          ]),
      },
    ],
  });
});
