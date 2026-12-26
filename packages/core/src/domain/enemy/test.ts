import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { actionsThisTurn, enemiesPerRoomAt, enemyStatsAt } from "./enemies.ts";
import { spec } from "./spec.ts";
import { ENEMY_STATS, type Speed } from "./stats.ts";

/** 力 0 から turns ターン過ごしたときの、ターンごとの動ける回数 */
const actionsOver = (speed: Speed, turns: number): number[] => {
  let energy = 0;
  return Array.from({ length: turns }, () => {
    const next = actionsThisTurn(energy, speed);
    energy = next.energy;
    return next.actions;
  });
};

describe("enemy", () => {
  specIt(spec, "depth.first", {
    when: {
      desc: "地下 1 階の敵の能力を見る",
      run: () => enemyStatsAt("goblin", 1),
    },
    yields: {
      desc: "元の能力と経験値のまま",
      run: (stats) => expect(stats).toEqual(ENEMY_STATS.goblin),
    },
  });

  specIt(spec, "depth.deeper", {
    when: {
      desc: "深い階の敵の能力を見る",
      run: () => enemyStatsAt("goblin", 5),
    },
    yields: [
      {
        desc: "体力・攻撃力・防御力が伸びる",
        // 4 階分: 体力 6 + 6 × 100% = 12、攻撃力 3 + 2、防御力 1 + 1
        run: (stats) => expect(stats).toMatchObject({ hp: 12, atk: 5, def: 2 }),
      },
      {
        desc: "倒したときの経験値も増える",
        run: (stats) => expect(stats.xp).toBe(8),
      },
    ],
  });

  specIt(spec, "depth.count", {
    when: {
      desc: "階ごとの 1 部屋の敵の数の上限を見る",
      run: () => [1, 2, 3, 4, 5, 6, 9].map(enemiesPerRoomAt),
    },
    yields: [
      {
        desc: "2 階ごとに 1 体増える",
        run: (counts) => expect(counts.slice(0, 5)).toEqual([1, 1, 2, 2, 3]),
      },
      {
        desc: "3 体で止まる",
        run: (counts) => expect(counts.slice(5)).toEqual([3, 3]),
      },
    ],
  });

  specIt(spec, "speed.normal", {
    when: {
      desc: "ふつうの速さの敵が何ターンか過ごす",
      run: () => actionsOver("normal", 3),
    },
    yields: {
      desc: "毎ターン 1 回動ける",
      run: (actions) => expect(actions).toEqual([1, 1, 1]),
    },
  });

  specIt(spec, "speed.fast", {
    when: {
      desc: "速い敵が 1 ターン過ごす",
      run: () => actionsOver("fast", 1),
    },
    yields: {
      desc: "2 回動ける",
      run: (actions) => expect(actions).toEqual([2]),
    },
  });

  specIt(spec, "speed.slow", {
    when: {
      desc: "遅い敵が何ターンか過ごす",
      run: () => actionsOver("slow", 4),
    },
    yields: {
      desc: "2 ターンに 1 回だけ動ける",
      run: (actions) => expect(actions).toEqual([0, 1, 0, 1]),
    },
  });
});
