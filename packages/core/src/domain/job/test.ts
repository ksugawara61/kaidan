import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import type { Job } from "../../domain/state/types.ts";
import {
  type JobSummary,
  learnedSkills,
  skillCost,
  skillPower,
  skillsLearnedAt,
  summarizeJobs,
} from "./index.ts";
import { spec } from "./spec.ts";

describe("job", () => {
  specIt(spec, "skills.by-level", {
    given: { desc: "魔法使い", run: (): Job => "mage" },
    when: {
      desc: "レベルごとに覚えている技を見る",
      run: (job: Job) => ({
        lv1: learnedSkills(job, 1),
        lv8: learnedSkills(job, 8),
        at3: skillsLearnedAt(job, 3),
        at4: skillsLearnedAt(job, 4),
      }),
    },
    yields: [
      {
        desc: "Lv 1 は火の玉だけ",
        run: ({ lv1 }) => expect(lv1).toEqual(["fireball"]),
      },
      {
        desc: "Lv 8 で火の玉・吹き飛ばし・眠り・雷の 4 つになる",
        run: ({ lv8 }) =>
          expect(lv8).toEqual(["fireball", "gust", "lull", "thunder"]),
      },
      {
        desc: "ちょうど覚えたレベルでだけ、覚えた技として出る",
        run: ({ at3, at4 }) => {
          expect(at3).toEqual(["gust"]);
          expect(at4).toEqual([]);
        },
      },
    ],
  });

  specIt(spec, "skills.none", {
    given: { desc: "剣士", run: (): Job => "swordsman" },
    when: {
      desc: "Lv 20 で覚えている技を見る",
      run: (job: Job) => learnedSkills(job, 20),
    },
    yields: { desc: "技はない", run: (skills) => expect(skills).toEqual([]) },
  });

  specIt(spec, "summary.list", {
    when: { desc: "職業を選ぶ画面の並びを見る", run: () => summarizeJobs() },
    yields: [
      {
        desc: "剣士・戦士・魔法使い・僧侶の順",
        run: (jobs: JobSummary[]) =>
          expect(jobs.map((j) => j.name)).toEqual([
            "剣士",
            "戦士",
            "魔法使い",
            "僧侶",
          ]),
      },
      {
        desc: "覚える技を覚えるレベルと一緒に出す",
        run: (jobs: JobSummary[]) => {
          expect(jobs[0]?.skills).toEqual([]);
          expect(jobs[3]?.skills).toEqual(["祈る（Lv 1）"]);
        },
      },
    ],
  });

  specIt(spec, "power.level", {
    when: {
      desc: "火の玉の強さをレベルごとに見る",
      run: () => [1, 2, 3].map((lv) => skillPower("fireball", lv)),
    },
    yields: {
      desc: "レベルが 1 上がるごとに 3 強くなる",
      run: (powers: number[]) => expect(powers).toEqual([8, 11, 14]),
    },
  });

  specIt(spec, "cost.ratio", {
    when: {
      desc: "渾身の一撃と火の玉で払う量を、最大体力 24 と 60 で見る",
      run: () => ({
        smash: [24, 60].map((hp) => skillCost("smash", hp)),
        fireball: [24, 60].map((hp) => skillCost("fireball", hp)),
      }),
    },
    yields: [
      {
        desc: "渾身の一撃は最大体力の 15%（切り上げ）で、体力が増えると重くなる",
        run: ({ smash }) => expect(smash).toEqual([4, 9]),
      },
      {
        desc: "火の玉は満腹度 4 のまま変わらない",
        run: ({ fireball }) => expect(fireball).toEqual([4, 4]),
      },
    ],
  });
});
