import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import type { Speed } from "#game/shared/actor/types.ts";
import { dropOf, dropRoll, RARE_DROP_PERCENT } from "./drops.ts";
import { distanceTo, enemyAt, enemyCells, enemyCenter } from "./footprint.ts";
import {
  actionsThisTurn,
  enemiesPerRoomAt,
  enemyKindsAt,
  enemyStatsAt,
} from "./index.ts";
import { spec } from "./spec.ts";
import { ENEMY_STATS } from "./stats.ts";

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
        // 4 階分: 体力 6 + 6 × 60% = 9、攻撃力 3 + 2、防御力 1 + 1
        run: (stats) => expect(stats).toMatchObject({ hp: 9, atk: 5, def: 2 }),
      },
      {
        desc: "倒したときの経験値も増える",
        // 経験値 4 + 4 × 48% = 5
        run: (stats) => expect(stats.xp).toBe(5),
      },
    ],
  });

  specIt(spec, "depth.kinds", {
    when: {
      desc: "浅い階・中くらいの階・深い階に出る敵の種類を見る",
      run: () => ({
        shallow: enemyKindsAt(1),
        middle: enemyKindsAt(12),
        deep: enemyKindsAt(25),
      }),
    },
    yields: [
      {
        desc: "弱い敵は浅い階にしか出ない",
        run: ({ shallow, deep }) => {
          expect(shallow).toContain("rat");
          expect(deep).not.toContain("rat");
        },
      },
      {
        desc: "強い敵は深い階にだけ出る",
        run: ({ shallow, middle, deep }) => {
          expect(shallow).not.toContain("knight");
          expect(middle).toContain("berserker");
          expect(middle).not.toContain("knight");
          expect(deep).toContain("knight");
        },
      },
      {
        desc: "店主とボスは自然には出ない",
        run: ({ deep }) => {
          expect(deep).not.toContain("shopkeeper");
          expect(deep).not.toContain("ash-dragon");
        },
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

  specIt(spec, "footprint.boss", {
    given: {
      desc: "左上が (3, 4) のボス",
      run: () => ({ kind: "horned-beast" as const, pos: { x: 3, y: 4 } }),
    },
    when: {
      desc: "占めるマス・そのマスにいる敵・離れた所からの距離を見る",
      run: (boss: { kind: "horned-beast"; pos: { x: number; y: number } }) => ({
        cells: enemyCells(boss),
        found: enemyAt([boss], { x: 4, y: 5 }),
        far: distanceTo(boss, { x: 6, y: 5 }),
        center: enemyCenter(boss),
        boss,
      }),
    },
    yields: [
      {
        desc: "(3, 4) から (4, 5) までの 2 × 2 マスを占める",
        run: ({ cells }) =>
          expect(cells).toEqual([
            { x: 3, y: 4 },
            { x: 4, y: 4 },
            { x: 3, y: 5 },
            { x: 4, y: 5 },
          ]),
      },
      {
        desc: "右下の (4, 5) を見ても、そのボスが見つかる",
        run: ({ found, boss }) => expect(found).toBe(boss),
      },
      {
        desc: "右へ 2 マス離れた (6, 5) からは、いちばん近いマスまでの 2 マスと数える",
        run: ({ far }) => expect(far).toBe(2),
      },
      {
        desc: "真ん中は (3.5, 4.5)",
        run: ({ center }) => expect(center).toEqual({ x: 3.5, y: 4.5 }),
      },
    ],
  });

  specIt(spec, "footprint.small", {
    given: {
      desc: "(3, 4) のネズミ",
      run: () => ({ kind: "rat" as const, pos: { x: 3, y: 4 } }),
    },
    when: {
      desc: "占めるマスを見る",
      run: (rat: { kind: "rat"; pos: { x: number; y: number } }) =>
        enemyCells(rat),
    },
    yields: {
      desc: "(3, 4) の 1 マスだけ",
      run: (cells) => expect(cells).toEqual([{ x: 3, y: 4 }]),
    },
  });

  specIt(spec, "drop.boss", {
    when: {
      desc: "ボスが倒れたときに落とす素材を見る",
      run: () => ({
        beast: dropOf("horned-beast", 1, 1),
        dragon: dropOf("ash-dragon", 1, 1),
      }),
    },
    yields: [
      {
        desc: "岩角の獣は岩角 2 つと獣の毛皮 2 つ",
        run: ({ beast }) =>
          expect(beast).toEqual({ "rock-horn": 2, "beast-hide": 2 }),
      },
      {
        desc: "灰の竜は灰竜の鱗 3 つと灰竜の牙 1 つ",
        run: ({ dragon }) =>
          expect(dragon).toEqual({ "ash-scale": 3, "ash-fang": 1 }),
      },
    ],
  });

  specIt(spec, "drop.rare", {
    when: {
      desc: "道中の敵が倒れたときに落とす素材を見る",
      // シード 2 の id 1 は当たり（0）、シード 1 の id 1 は外れ（51）
      run: () => ({
        hit: dropOf("rat", 2, 1),
        again: dropOf("rat", 2, 1),
        miss: dropOf("rat", 1, 1),
        keeper: dropOf("shopkeeper", 2, 1),
      }),
    },
    yields: [
      {
        desc: "当たりの数が出たときだけ 1 つ落とす",
        run: ({ hit, miss }) => {
          expect(hit).toEqual({ bone: 1 });
          expect(miss).toEqual({});
        },
      },
      {
        desc: "同じシードと id なら何度見ても同じ",
        run: ({ hit, again }) => expect(again).toEqual(hit),
      },
      {
        desc: "素材を持たない敵（店主）は何も落とさない",
        run: ({ keeper }) => expect(keeper).toEqual({}),
      },
    ],
  });

  specIt(spec, "drop.rate", {
    when: {
      desc: "たくさんのシードで道中の敵が落とすかを数える",
      run: () =>
        Array.from({ length: 5000 }, (_, s) => dropRoll(s, s % 40)).filter(
          (n) => n < RARE_DROP_PERCENT,
        ).length / 5000,
    },
    yields: {
      desc: "おおよそ RARE_DROP_PERCENT の割合で落とす",
      run: (rate: number) =>
        expect(Math.abs(rate * 100 - RARE_DROP_PERCENT)).toBeLessThan(2),
    },
  });

  specIt(spec, "kinds.favored", {
    given: {
      desc: "水苔の岩屋（ゼリー・コウモリ・ネズミが出やすい）",
      run: () => ({ kinds: ["jelly", "bat", "rat"] as const, weight: 2 }),
    },
    when: {
      desc: "地下 3 階に出る敵の並びを見る",
      run: (favored: {
        kinds: readonly ("jelly" | "bat" | "rat")[];
        weight: number;
      }) => ({
        plain: enemyKindsAt(3),
        moss: enemyKindsAt(3, favored),
      }),
    },
    yields: [
      {
        desc: "出やすい敵は 2 つずつ、ほかの敵は 1 つずつ並ぶ",
        run: ({ plain, moss }) => {
          const count = (k: string) => moss.filter((m) => m === k).length;
          expect(["jelly", "bat", "rat"].map(count)).toEqual([2, 2, 2]);
          expect(count("orc")).toBe(1);
          expect(moss).toHaveLength(plain.length + 3);
        },
      },
      {
        desc: "出やすい敵がなければ、出る敵を 1 つずつ並べた今までの並び",
        run: ({ plain }) =>
          expect(plain).toEqual(
            (Object.keys(ENEMY_STATS) as (keyof typeof ENEMY_STATS)[]).filter(
              (k) =>
                ENEMY_STATS[k].minDepth <= 3 &&
                3 <= (ENEMY_STATS[k].maxDepth ?? Number.POSITIVE_INFINITY),
            ),
          ),
      },
    ],
  });
});
