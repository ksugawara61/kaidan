import { newGame } from "@kaidan/core";
import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { checkInvariants, parseGear, playOnce, type RunResult } from "./run.ts";
import { spec } from "./spec.ts";

/** CI で回す回数。数値の調整は pnpm --filter @kaidan/sim sim で数千回回す */
const SEEDS = Array.from({ length: 10 }, (_, i) => i + 1);

describe("run", () => {
  specIt(spec, "many-seeds", {
    when: {
      desc: "ボットに何十回か冒険させる",
      run: () => SEEDS.map((seed) => playOnce(seed)),
    },
    yields: [
      {
        desc: "どの冒険も踏破か倒れるかで終わり、手詰まりにならない",
        run: (results: RunResult[]) =>
          expect(results.filter((r) => r.outcome === "stuck")).toEqual([]),
      },
      {
        desc: "どの手のあとでも不変条件が破れない",
        run: (results: RunResult[]) =>
          expect(results.filter((r) => r.violations.length > 0)).toEqual([]),
      },
    ],
  });

  specIt(spec, "gear.parse", {
    when: {
      desc: "コマンドラインの工房の装備の名前を読む",
      run: () => ({
        none: parseGear("", "weapon"),
        sword: parseGear("horn-sword", "weapon"),
        wrong: () => parseGear("horn-sword", "shield"),
      }),
    },
    yields: [
      {
        desc: "空なら持ち込まない",
        run: ({ none }) => expect(none).toBeUndefined(),
      },
      {
        desc: "枠に合う名前ならその装備",
        run: ({ sword }) => expect(sword).toBe("horn-sword"),
      },
      {
        desc: "枠に合わない名前は投げる",
        run: ({ wrong }) => expect(wrong).toThrow("shield は"),
      },
    ],
  });

  specIt(spec, "same-seed", {
    when: {
      desc: "同じシードで 2 回冒険させる",
      run: () => [playOnce(7), playOnce(7)] as const,
    },
    yields: {
      desc: "同じ結果になる",
      run: ([a, b]) => expect(a).toEqual(b),
    },
  });

  specIt(spec, "invariants.broken", {
    given: {
      desc: "敵が壁の中にいて、プレイヤーの HP が最大を超えている",
      run: () => {
        const s = newGame(1);
        const wall = s.floor.map.tiles.indexOf("wall");
        const pos = {
          x: wall % s.floor.map.width,
          y: Math.floor(wall / s.floor.map.width),
        };
        return {
          ...s,
          hero: {
            ...s.hero,
            player: { ...s.hero.player, hp: s.hero.player.maxHp + 1 },
          },
          floor: {
            ...s.floor,
            enemies: [
              {
                ...s.hero.player,
                id: 99,
                kind: "rat" as const,
                pos,
                energy: 0,
              },
            ],
          },
        };
      },
    },
    when: { desc: "不変条件を確かめる", run: (s) => checkInvariants(s) },
    yields: {
      desc: "破れた決まりを説明つきで返す",
      run: (problems) =>
        expect(problems).toEqual(["HP が最大を超えた", "敵 99 が壁の中"]),
    },
  });
});
