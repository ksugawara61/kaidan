import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { ENEMY_STATS, enemiesPerRoomAt, enemyStatsAt } from "./enemies.ts";
import { spec } from "./spec.ts";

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
});
