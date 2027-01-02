import type { HuntReport, RunRecord } from "@kaidan/core";
import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { spec } from "./spec";
import { type HuntView, transformHunt, transformWaiting } from "./transform";

const BEST: HuntReport = {
  boss: "frost-wolf",
  name: "霜の大狼",
  size: { height: 321, weight: 1234 },
  kills: 3,
  first: false,
  best: true,
  previous: { height: 305, weight: 980 },
};

const END = { stage: 5, tick: 0 };

describe("home.hunt", () => {
  specIt(spec, "best", {
    given: {
      desc: "身長 321 cm・体重 1,234 kg の霜の大狼を倒し、過去の最大を超えた 3 回目の討伐",
      run: () => BEST,
    },
    when: {
      desc: "演出を最後まで進めた討伐レポートを画面に出す形にする",
      run: (r: HuntReport) => transformHunt(r, END),
    },
    yields: [
      {
        desc: "身長は「3.21 m」、体重は 3 桁ごとに区切った「1,234 kg」",
        run: (v: HuntView) => {
          expect(v.height).toBe("3.21 m");
          expect(v.weight).toBe("1,234 kg");
        },
      },
      {
        desc: "金の印は「最大記録を更新！」",
        run: (v: HuntView) => expect(v.badge).toBe("最大記録を更新！"),
      },
      {
        desc: "3 回目の討伐と、これまでの最大が並ぶ",
        run: (v: HuntView) =>
          expect(v.lines).toEqual([
            "3 回目の討伐",
            "これまでの最大 3.05 m・980 kg",
          ]),
      },
    ],
  });

  specIt(spec, "first", {
    given: {
      desc: "初めて苔の大蛙を倒した",
      run: (): HuntReport => ({
        boss: "moss-toad",
        name: "苔の大蛙",
        size: { height: 150, weight: 320 },
        kills: 1,
        first: true,
        best: false,
      }),
    },
    when: {
      desc: "演出を最後まで進めた討伐レポートを画面に出す形にする",
      run: (r: HuntReport) => transformHunt(r, END),
    },
    yields: {
      desc: "金の印は「初討伐！」で、回数とこれまでの最大は出ない",
      run: (v: HuntView) => {
        expect(v.badge).toBe("初討伐！");
        expect(v.lines).toEqual([]);
      },
    },
  });

  specIt(spec, "plain", {
    given: {
      desc: "最大を超えなかった 2 回目の討伐",
      run: (): HuntReport => ({ ...BEST, kills: 2, best: false }),
    },
    when: {
      desc: "演出を最後まで進めた討伐レポートを画面に出す形にする",
      run: (r: HuntReport) => transformHunt(r, END),
    },
    yields: {
      desc: "金の印は出ない",
      run: (v: HuntView) => expect(v.badge).toBe(""),
    },
  });

  specIt(spec, "rolling", {
    given: { desc: "最大記録を更新した討伐", run: () => BEST },
    when: {
      desc: "数字を回している途中（段 2）、身長だけ止まったとき（段 3）、体重も止まったとき（段 4）の形にする",
      run: (r: HuntReport) =>
        [2, 3, 4].map((stage) => transformHunt(r, { stage, tick: 5 })),
    },
    yields: [
      {
        desc: "回っている途中は数字だけが入れ替わり、桁の数・「.」「,」・単位はそのまま",
        run: ([rolling]: HuntView[]) => {
          expect(rolling?.height).toMatch(/^\d\.\d\d m$/);
          expect(rolling?.height).not.toBe("3.21 m");
          expect(rolling?.weight).toMatch(/^\d,\d\d\d kg$/);
        },
      },
      {
        desc: "止まった数字から本当の大きさになる",
        run: ([, height, weight]: HuntView[]) => {
          expect(height?.height).toBe("3.21 m");
          expect(height?.weight).not.toBe("1,234 kg");
          expect(weight?.weight).toBe("1,234 kg");
        },
      },
      {
        desc: "金の印は段 5 まで出ない",
        run: (views: HuntView[]) =>
          expect(views.map((v) => v.badge)).toEqual(["", "", ""]),
      },
    ],
  });

  specIt(spec, "waiting", {
    given: {
      desc: "ボスを倒した冒険・倒れた冒険",
      run: () => {
        const base: RunRecord = {
          seed: 6,
          dungeon: "frost",
          status: "cleared",
          depth: 13,
          turn: 900,
          level: 9,
          gold: 0,
          items: [],
          endedAt: 1,
        };
        return { cleared: base, dead: { ...base, status: "dead" as const } };
      },
    },
    when: {
      desc: "図鑑に足し終える前と、足し終えた（成功・読み書きの失敗・レポートなし）あとで、結果を隠して待つかを見る",
      run: ({ cleared, dead }: { cleared: RunRecord; dead: RunRecord }) => ({
        before: transformWaiting(cleared, { settled: false }),
        // 成功しても失敗しても、service は足し終えたことだけを settled で渡す
        after: transformWaiting(cleared, { settled: true }),
        dead: transformWaiting(dead, { settled: false }),
        none: transformWaiting(undefined, { settled: false }),
      }),
    },
    yields: [
      {
        desc: "ボスを倒した冒険は、足し終えるまでだけ結果を隠す",
        run: ({ before }) => expect(before).toBe(true),
      },
      {
        desc: "足し終えたら、レポートがなくても（失敗したときも）結果を出す",
        run: ({ after }) => expect(after).toBe(false),
      },
      {
        desc: "倒れた冒険は待たずに結果を出す",
        run: ({ dead, none }) => {
          expect(dead).toBe(false);
          expect(none).toBe(false);
        },
      },
    ],
  });
});
