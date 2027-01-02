import type {
  Catalog,
  DungeonSummary,
  JobSummary,
  RunRecord,
} from "@kaidan/core";
import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { spec } from "./spec";
import {
  type DungeonsView,
  transformDungeons,
  transformJobs,
  transformRecords,
  transformResult,
} from "./transform";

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

/** ダンジョンを選ぶ画面の並び（core の summarizeDungeons と同じ形） */
const SHALLOW: DungeonSummary = {
  dungeon: "shallow",
  name: "岩角の洞",
  tier: "初級",
  depth: 5,
  description: "最初の狩り",
};
const DEEP: DungeonSummary = {
  dungeon: "deep",
  name: "灰の深淵",
  tier: "上級",
  depth: 25,
  description: "長い旅",
};
const DUNGEONS = [SHALLOW, DEEP];

/** 素材の名前（core の MATERIAL_DEFS と同じ形） */
const MATERIALS: Catalog["materials"] = {
  "rock-horn": { name: "岩角" },
  "beast-hide": { name: "獣の毛皮" },
  "ash-scale": { name: "灰竜の鱗" },
  "ash-fang": { name: "灰竜の牙" },
  "moss-hide": { name: "苔むした皮" },
  "toad-web": { name: "大蛙の水かき" },
  "frost-pelt": { name: "霜狼の毛皮" },
  "ice-fang": { name: "氷の牙" },
  bone: { name: "獣の骨" },
  scrap: { name: "鉄くず" },
};

const CATALOG = { jobs: JOBS, dungeons: DUNGEONS, materials: MATERIALS };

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
  dungeon: "shallow",
  status: "cleared",
  depth: 5,
  cause: undefined,
  items: ["パン", "剣+2"],
  materials: { bone: 1, "rock-horn": 2 },
});

describe("home", () => {
  specIt(spec, "records", {
    given: {
      desc: "倒れた冒険と踏破した冒険の記録がある",
      run: () => [record(), cleared],
    },
    when: {
      desc: "記録の一覧に出す形にする",
      run: (records) => transformRecords(records, CATALOG),
    },
    yields: [
      {
        desc: "倒れた冒険はダンジョン・職業・階・倒した相手が出る（どちらもない古い記録は灰の深淵の剣士）",
        run: (view) =>
          expect(view.lines[0]).toBe(
            "12/26　灰の深淵・剣士・地下 7 階・オークに倒れた・Lv 6・812 ターン",
          ),
      },
      {
        desc: "ボスを倒した冒険はダンジョン・職業と討伐が出る",
        run: (view) =>
          expect(view.lines[1]).toContain(
            "岩角の洞・魔法使い・地下 5 階・討伐",
          ),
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
      run: (r) => transformResult(r, CATALOG),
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
            "灰の深淵・剣士・地下 7 階・Lv 6・812 ターン",
            "オークに倒れた",
            "所持金 120 G",
            "持ち物: なし",
            "持ち帰った素材（倒れたので半分）: なし",
          ]),
      },
      {
        desc: "持ち帰った素材は半分になったと書く（何もなければなし）",
        run: (view) =>
          expect(view.lines.at(-1)).toBe(
            "持ち帰った素材（倒れたので半分）: なし",
          ),
      },
    ],
  });

  specIt(spec, "result.cleared", {
    given: { desc: "岩角の洞のボスを倒した", run: () => cleared },
    when: {
      desc: "結果の画面に出す形にする",
      run: (r) => transformResult(r, CATALOG),
    },
    yields: [
      {
        desc: "見出しは「討伐！」で、倒れた理由は出ない",
        run: (view) => {
          expect(view.title).toBe("討伐！");
          expect(view.lines).toContain("持ち物: パン、剣+2");
          expect(view.lines.some((l) => l.includes("倒れた"))).toBe(false);
        },
      },
      {
        desc: "持ち帰った素材が決まった順（岩角が先）で並ぶ",
        run: (view) =>
          expect(view.lines).toContain("持ち帰った素材: 岩角 ×2、獣の骨 ×1"),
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

  specIt(spec, "dungeons", {
    given: {
      desc: "初級の岩角の洞ともう 1 つの初級、上級の灰の深淵",
      run: () => [SHALLOW, { ...SHALLOW, name: "もう 1 つの初級" }, DEEP],
    },
    when: {
      desc: "ダンジョンを選ぶ画面に出す形にする",
      run: (dungeons: DungeonSummary[]) => transformDungeons(dungeons),
    },
    yields: [
      {
        desc: "名前と、深さ・説明が同じ並びで並ぶ",
        run: (view: DungeonsView) => {
          expect(view.names).toEqual([
            "岩角の洞",
            "もう 1 つの初級",
            "灰の深淵",
          ]);
          expect(view.lines[0]).toBe("地下 5 階\n最初の狩り");
        },
      },
      {
        desc: "級の見出しは級の最初の行にだけ付く",
        run: (view: DungeonsView) =>
          expect(view.headings).toEqual(["初級", "", "上級"]),
      },
    ],
  });
});
