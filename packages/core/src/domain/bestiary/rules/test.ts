import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import type { RunRecord } from "#game/rules/record/index.ts";
import { bossSize } from "#game/sub-domains/floor/sub-domains/boss/size.ts";
import { type Bestiary, EMPTY_BESTIARY } from "../index.ts";
import {
  type HuntReport,
  loadBestiary,
  recordHunt,
  reportHunt,
  summarizeBestiary,
} from "./index.ts";
import { spec } from "./spec.ts";

const run = (
  seed: number,
  dungeon: RunRecord["dungeon"],
  status: RunRecord["status"] = "cleared",
): RunRecord => ({
  seed,
  dungeon,
  status,
  depth: 5,
  turn: 100,
  level: 5,
  gold: 0,
  items: [],
  endedAt: seed * 1000,
});

/** 霜の大狼がふつうより小さい・大きいシード（身長で比べる） */
const height = (seed: number) => bossSize("frost-wolf", seed)?.height ?? 0;
const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);
const SMALL = SEEDS.reduce((a, b) => (height(b) < height(a) ? b : a));
const BIG = SEEDS.reduce((a, b) => (height(b) > height(a) ? b : a));

describe("bestiary.hunt", () => {
  specIt(spec, "record", {
    given: { desc: "空の図鑑", run: () => EMPTY_BESTIARY },
    when: {
      desc: "岩角の洞でボスを倒した冒険・倒れた冒険・ダンジョンが入る前の記録を足す",
      run: (b: Bestiary) =>
        [
          run(7, "shallow"),
          run(8, "shallow", "dead"),
          run(9, undefined),
        ].reduce(recordHunt, b),
    },
    yields: [
      {
        desc: "倒した冒険だけが、岩角の獣の 1 回として入る",
        run: (b: Bestiary) => {
          expect(Object.keys(b.bosses)).toEqual(["horned-beast"]);
          expect(b.bosses["horned-beast"]?.kills).toBe(1);
        },
      },
      {
        desc: "大きさはその冒険のシードで決まる",
        run: (b: Bestiary) =>
          expect(b.bosses["horned-beast"]?.largest).toEqual({
            ...bossSize("horned-beast", 7),
            key: "7:7000",
          }),
      },
    ],
  });

  specIt(spec, "load", {
    given: {
      desc: "図鑑を保存していない端末に、ボスを倒した冒険が 3 つ残っている（1 つは倒れた冒険）",
      run: () =>
        JSON.stringify([
          run(BIG, "frost"),
          run(3, "frost", "dead"),
          run(SMALL, "frost"),
          run(5, "deep"),
        ]),
    },
    when: {
      desc: "図鑑を読み、続けて最新の冒険をもう一度足す",
      run: (records: string) => {
        const loaded = loadBestiary(null, records);
        return { loaded, again: recordHunt(loaded, run(BIG, "frost")) };
      },
    },
    yields: [
      {
        desc: "残っている記録から、倒した回数と最大・最小が入る",
        run: ({ loaded }) => {
          const wolf = loaded.bosses["frost-wolf"];
          expect(wolf?.kills).toBe(2);
          expect(wolf?.largest.key).toBe(`${BIG}:${BIG * 1000}`);
          expect(wolf?.smallest.key).toBe(`${SMALL}:${SMALL * 1000}`);
          expect(loaded.bosses["ash-dragon"]?.kills).toBe(1);
        },
      },
      {
        desc: "記録から入れた冒険は二重に数えない",
        run: ({ loaded, again }) => expect(again).toBe(loaded),
      },
    ],
  });

  specIt(spec, "load.pending", {
    given: {
      desc: "図鑑を保存していない端末で、いま終わった冒険がもう記録に入っている",
      run: () => JSON.stringify([run(BIG, "frost"), run(SMALL, "frost")]),
    },
    when: {
      desc: "その冒険を外して図鑑を読み、その冒険のレポートを作る",
      run: (records: string) =>
        reportHunt(
          loadBestiary(null, records, run(BIG, "frost")),
          run(BIG, "frost"),
        ),
    },
    yields: {
      desc: "外して作った図鑑なので、前の最大がレポートに出る",
      run: (r?: HuntReport) =>
        expect(r).toMatchObject({
          kills: 2,
          best: true,
          previous: bossSize("frost-wolf", SMALL),
        }),
    },
  });

  specIt(spec, "load.saved", {
    given: {
      desc: "図鑑を保存した端末",
      run: () =>
        JSON.stringify(
          [run(1, "moss"), run(2, "moss")].reduce(recordHunt, EMPTY_BESTIARY),
        ),
    },
    when: {
      desc: "図鑑を読む",
      run: (json: string) => loadBestiary(json, "[]"),
    },
    yields: {
      desc: "冒険の記録が消えていても、保存した回数のまま",
      run: (b: Bestiary) => expect(b.bosses["moss-toad"]?.kills).toBe(2),
    },
  });

  specIt(spec, "report", {
    given: {
      desc: "霜の大狼を 1 回倒した図鑑",
      run: () => recordHunt(EMPTY_BESTIARY, run(SMALL, "frost")),
    },
    when: {
      desc: "もっと大きい霜の大狼を倒した冒険のレポートを作る",
      run: (b: Bestiary) => reportHunt(b, run(BIG, "frost")),
    },
    yields: [
      {
        desc: "名前・大きさ・2 回目の討伐が入る",
        run: (r?: HuntReport) =>
          expect(r).toMatchObject({
            boss: "frost-wolf",
            name: "霜の大狼",
            size: bossSize("frost-wolf", BIG),
            kills: 2,
            first: false,
          }),
      },
      {
        desc: "最大記録の更新の印が付き、前の最大も入る",
        run: (r?: HuntReport) => {
          expect(r?.best).toBe(true);
          expect(r?.previous).toEqual(bossSize("frost-wolf", SMALL));
        },
      },
    ],
  });

  specIt(spec, "report.first", {
    given: { desc: "空の図鑑", run: () => EMPTY_BESTIARY },
    when: {
      desc: "初めて苔の大蛙を倒した冒険のレポートを作る",
      run: (b: Bestiary) => reportHunt(b, run(4, "moss")),
    },
    yields: {
      desc: "初めての討伐で、最大記録の更新の印は付かない",
      run: (r?: HuntReport) =>
        expect(r).toMatchObject({ kills: 1, first: true, best: false }),
    },
  });

  specIt(spec, "report.retry", {
    given: {
      desc: "ある冒険で倒したボスが最大の図鑑",
      run: () => recordHunt(EMPTY_BESTIARY, run(BIG, "frost")),
    },
    when: {
      desc: "同じシードでもう一度入って倒した冒険のレポートを作る",
      run: (b: Bestiary) => reportHunt(b, { ...run(BIG, "frost"), endedAt: 1 }),
    },
    yields: {
      desc: "大きさは同じなので、回数は増えるが最大記録の更新の印は付かない",
      run: (r?: HuntReport) =>
        expect(r).toMatchObject({ kills: 2, first: false, best: false }),
    },
  });

  specIt(spec, "report.counted", {
    given: {
      desc: "最大記録を更新した冒険を、もう足した図鑑",
      run: () =>
        [run(SMALL, "frost"), run(BIG, "frost")].reduce(
          recordHunt,
          EMPTY_BESTIARY,
        ),
    },
    when: {
      desc: "同じ冒険のレポートをもう一度作る",
      run: (b: Bestiary) => reportHunt(b, run(BIG, "frost")),
    },
    yields: {
      desc: "回数は増えず、最大記録の更新の印はそのまま付く",
      run: (r?: HuntReport) =>
        expect(r).toMatchObject({ kills: 2, best: true }),
    },
  });

  specIt(spec, "report.dead", {
    when: {
      desc: "倒れた冒険のレポートを作る",
      run: () => reportHunt(EMPTY_BESTIARY, run(3, "frost", "dead")),
    },
    yields: {
      desc: "レポートはない",
      run: (r?: HuntReport) => expect(r).toBeUndefined(),
    },
  });

  specIt(spec, "summary", {
    given: {
      desc: "岩角の獣を 2 回倒した図鑑",
      run: () =>
        [run(1, "shallow"), run(2, "shallow")].reduce(
          recordHunt,
          EMPTY_BESTIARY,
        ),
    },
    when: {
      desc: "図鑑の画面に出す並びにする",
      run: (b: Bestiary) => summarizeBestiary(b),
    },
    yields: [
      {
        desc: "ダンジョンの並びの順に 4 体のボスが並ぶ",
        run: (lines) =>
          expect(lines.map((l) => l.boss)).toEqual([
            "horned-beast",
            "moss-toad",
            "frost-wolf",
            "ash-dragon",
          ]),
      },
      {
        desc: "倒したボスは回数と最大・最小、倒していないボスは回数 0",
        run: (lines) => {
          expect(lines[0]?.kills).toBe(2);
          expect(lines[0]?.largest).toBeDefined();
          expect(lines[1]).toEqual({
            boss: "moss-toad",
            name: "苔の大蛙",
            dungeon: "水苔の岩屋",
            kills: 0,
          });
        },
      },
    ],
  });
});
