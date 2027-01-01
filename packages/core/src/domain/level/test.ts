import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { JOB_DEFS } from "../../domain/job/index.ts";
import type { Actor } from "../../domain/state/types.ts";
import {
  gainXp,
  type LevelUpResult,
  type Progress,
  xpToNext,
} from "./index.ts";
import { spec } from "./spec.ts";

const player: Actor = {
  id: 0,
  pos: { x: 0, y: 0 },
  hp: 15,
  maxHp: 20,
  atk: 4,
  def: 1,
};
const start: Progress = { player, level: 1, xp: 0 };

describe("level", () => {
  specIt(spec, "xp.below", {
    given: { desc: "Lv 1 で経験値が 0", run: () => start },
    when: {
      desc: "次のレベルに足りない経験値を得る",
      run: (p) => gainXp(p, 4),
    },
    yields: [
      {
        desc: "レベルは変わらない",
        run: (r: LevelUpResult) => {
          expect(r.level).toBe(1);
          expect(r.levelUps).toEqual([]);
          expect(r.player).toEqual(player);
        },
      },
      {
        desc: "経験値がたまる",
        run: (r: LevelUpResult) => expect(r.xp).toBe(4),
      },
    ],
  });

  specIt(spec, "xp.level-up", {
    given: {
      desc: "Lv 1 で次のレベルまであと少し",
      run: (): Progress => ({ ...start, xp: 8 }),
    },
    when: { desc: "足りる以上の経験値を得る", run: (p) => gainXp(p, 5) },
    yields: [
      {
        desc: "レベルが 1 上がる",
        run: (r: LevelUpResult) => {
          expect(r.level).toBe(2);
          expect(r.levelUps).toEqual([2]);
        },
      },
      {
        desc: "余った経験値は次のレベルに持ち越す",
        run: (r: LevelUpResult) => expect(r.xp).toBe(3),
      },
      {
        desc: "最大 HP・HP・攻撃力が伸びる",
        run: (r: LevelUpResult) =>
          expect(r.player).toMatchObject({ hp: 19, maxHp: 24, atk: 5, def: 2 }),
      },
    ],
  });

  specIt(spec, "xp.multi", {
    given: { desc: "Lv 1 で経験値が 0", run: () => start },
    when: {
      desc: "2 レベル分以上の経験値を一度に得る",
      run: (p) => gainXp(p, xpToNext(1) + xpToNext(2) + 1),
    },
    yields: [
      {
        desc: "2 レベル上がる",
        run: (r: LevelUpResult) => {
          expect(r.levelUps).toEqual([2, 3]);
          expect(r.xp).toBe(1);
        },
      },
      {
        desc: "防御力は偶数レベルで伸びる",
        run: (r: LevelUpResult) =>
          expect(r.player).toMatchObject({ maxHp: 28, atk: 6, def: 2 }),
      },
    ],
  });

  specIt(spec, "xp.growth", {
    given: {
      desc: "Lv 1 の魔法使い（攻撃は 2 レベルごと、最大 HP は 3 ずつ伸びる）",
      run: () => start,
    },
    when: {
      desc: "2 レベル分の経験値を一度に得る",
      run: (p) => gainXp(p, xpToNext(1) + xpToNext(2), JOB_DEFS.mage.growth),
    },
    yields: {
      desc: "攻撃力は Lv 2 でだけ伸び、最大 HP は 6 伸びる",
      run: (r: LevelUpResult) =>
        expect(r.player).toMatchObject({ maxHp: 26, atk: 5, def: 2 }),
    },
  });

  specIt(spec, "xp.table", {
    when: {
      desc: "次のレベルに要る経験値を見る",
      run: () => [1, 2, 3, 4].map(xpToNext),
    },
    yields: {
      desc: "レベルが上がるほど多く要る",
      run: (table) => expect(table).toEqual([10, 20, 30, 40]),
    },
  });
});
