import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { CONDITIONS } from "../../domain/condition/conditions.ts";
import type { GameState, SkillKind } from "../../domain/state/types.ts";
import { advance, fixture, withOver } from "../../rules/turn/fixture.ts";
import { spec } from "./spec.ts";

const cast = (s: GameState, skill: SkillKind) =>
  advance(s, { type: "skill", skill });

/** 右を向いた魔法使い */
const mage = (
  rows: readonly string[],
  level: number,
  more: { fullness?: number; enemyHp?: number } = {},
): GameState => ({
  ...fixture(rows, {
    enemyHp: 30,
    fullness: 50,
    ...more,
    progress: { job: "mage", level },
  }),
  hero: {
    ...fixture(rows, {
      enemyHp: 30,
      fullness: 50,
      ...more,
      progress: { job: "mage", level },
    }).hero,
    facing: "right",
  },
});

const LINE = ["########", "#@....r#", "########"];

/** 右を向いた戦士 */
const warrior = (
  rows: readonly string[],
  level: number,
  playerHp = 20,
): GameState => ({
  ...fixture(rows, {
    enemyHp: 30,
    playerHp,
    progress: { job: "warrior", level },
  }),
  hero: {
    ...fixture(rows, {
      enemyHp: 30,
      playerHp,
      progress: { job: "warrior", level },
    }).hero,
    facing: "right",
  },
});

describe("skill", () => {
  specIt(spec, "fireball.hit", {
    given: {
      desc: "Lv 1 の魔法使いで満腹度 50、向いている方向の離れた所に敵がいる",
      run: () => mage(LINE, 1),
    },
    when: { desc: "火の玉を唱える", run: (s) => cast(s, "fireball") },
    yields: [
      {
        desc: "敵に 8 のダメージ",
        run: (next: GameState) => {
          expect(next.floor.enemies[0]?.hp).toBe(22);
          expect(next.log).toContain("火の玉を唱えた。");
        },
      },
      {
        desc: "満腹度が 4 減り、手番を使う",
        run: (next: GameState) => {
          expect(next.hero.fullness).toBe(46);
          expect(next.turn).toBe(1);
        },
      },
    ],
  });

  specIt(spec, "fireball.level", {
    given: {
      desc: "Lv 4 の魔法使いで、向いている方向に敵がいる",
      run: () => mage(LINE, 4),
    },
    when: { desc: "火の玉を唱える", run: (s) => cast(s, "fireball") },
    yields: {
      desc: "レベルが上がった分だけ強く、17 のダメージ",
      run: (next: GameState) => expect(next.floor.enemies[0]?.hp).toBe(13),
    },
  });

  specIt(spec, "gust.knock", {
    given: {
      desc: "Lv 3 の魔法使いで、隣に敵がいて、その先 3 マスで壁",
      run: () => mage(["#######", "#@o...#", "#######"], 3, { enemyHp: 20 }),
    },
    when: { desc: "吹き飛ばしを唱える", run: (s) => cast(s, "gust") },
    yields: {
      desc: "敵は壁の手前まで飛ばされてダメージを受ける",
      run: (next: GameState) => {
        expect(next.floor.enemies[0]?.hp).toBe(12);
        // 飛ばされたあと 1 歩近づく
        expect(next.floor.enemies[0]?.pos.x).toBe(4);
      },
    },
  });

  specIt(spec, "lull.sleep", {
    given: {
      desc: "Lv 5 の魔法使いで、向いている方向に敵がいる",
      run: () => mage(LINE, 5),
    },
    when: { desc: "眠りを唱える", run: (s) => cast(s, "lull") },
    yields: {
      desc: "敵が眠る",
      run: (next: GameState) => {
        expect(next.floor.enemies[0]?.conditions?.sleep).toBeGreaterThan(0);
        expect(next.log).toContain(`ネズミは${CONDITIONS.sleep.start}。`);
      },
    },
  });

  specIt(spec, "thunder.all", {
    given: {
      desc: "Lv 8 の魔法使いで、見えている所に敵が 2 体いる",
      run: () =>
        mage(["########", "#@...r.#", "#....r.#", "########"], 8, {
          enemyHp: 40,
        }),
    },
    when: { desc: "雷を唱える", run: (s) => cast(s, "thunder") },
    yields: {
      desc: "どちらの敵にも 32 のダメージ",
      run: (next: GameState) =>
        expect(next.floor.enemies.map((e) => e.hp)).toEqual([8, 8]),
    },
  });

  specIt(spec, "pray.heal", {
    given: {
      desc: "体力 5 / 20 の僧侶で満腹度 50",
      run: () =>
        fixture(["#####", "#@..#", "#####"], {
          playerHp: 5,
          fullness: 50,
          progress: { job: "priest" },
        }),
    },
    when: { desc: "祈る", run: (s) => cast(s, "pray") },
    yields: [
      {
        desc: "体力が最大の 4 割（8）戻る",
        run: (next: GameState) => {
          expect(next.hero.player.hp).toBe(13);
          expect(next.log).toContain("祈った。");
        },
      },
      {
        desc: "満腹度が 10 減る",
        run: (next: GameState) => expect(next.hero.fullness).toBe(40),
      },
    ],
  });

  specIt(spec, "refuse.hungry", {
    given: {
      desc: "満腹度 3 の魔法使い",
      run: () => mage(LINE, 1, { fullness: 3 }),
    },
    when: { desc: "火の玉を唱えようとする", run: (s) => cast(s, "fireball") },
    yields: [
      {
        desc: "唱えられない",
        run: (next: GameState) => {
          expect(next.floor.enemies[0]?.hp).toBe(30);
          expect(next.log.at(-1)).toBe("お腹が空いていて力が出ない。");
        },
      },
      {
        desc: "満腹度もターンも変わらない",
        run: (next: GameState) => {
          expect(next.hero.fullness).toBe(3);
          expect(next.turn).toBe(0);
        },
      },
    ],
  });

  specIt(spec, "refuse.unlearned", {
    given: { desc: "Lv 1 の魔法使い", run: () => mage(LINE, 1) },
    when: {
      desc: "Lv 8 で覚える雷を唱えようとする",
      run: (s) => cast(s, "thunder"),
    },
    yields: {
      desc: "まだ使えないと出て、手番を使わない",
      run: (next: GameState) => {
        expect(next.log.at(-1)).toBe("雷はまだ使えない。");
        expect(next.turn).toBe(0);
        expect(next.hero.fullness).toBe(50);
      },
    },
  });

  specIt(spec, "refuse.job", {
    given: {
      desc: "剣士",
      run: (): GameState =>
        withOver(fixture(LINE, { fullness: 50 }), {
          hero: { facing: "right" },
        }),
    },
    when: { desc: "火の玉を唱えようとする", run: (s) => cast(s, "fireball") },
    yields: {
      desc: "使えず、手番を使わない",
      run: (next: GameState) => {
        expect(next.floor.enemies[0]?.hp).toBe(next.floor.enemies[0]?.maxHp);
        expect(next.turn).toBe(0);
      },
    },
  });

  specIt(spec, "smash.hit", {
    given: {
      desc: "Lv 1 の戦士で、向いている隣に敵がいる",
      run: () => warrior(["#####", "#@r.#", "#####"], 1),
    },
    when: { desc: "渾身の一撃を使う", run: (s) => cast(s, "smash") },
    yields: {
      desc: "攻撃力の 2 倍の 8 のダメージ",
      run: (next: GameState) => {
        expect(next.floor.enemies[0]?.hp).toBe(22);
        expect(next.log).toContain("渾身の一撃！");
      },
    },
  });

  specIt(spec, "sweep.all", {
    given: {
      desc: "体力 20 の Lv 4 の戦士で、右隣と左下に敵がいる",
      run: () => warrior(["#####", "#.@r#", "#r..#", "#####"], 4),
    },
    when: {
      desc: "なぎ払いを使う",
      run: (s) => ({
        next: cast(s, "sweep"),
        alone: cast({ ...s, floor: { ...s.floor, enemies: [] } }, "sweep"),
      }),
    },
    yields: [
      {
        desc: "どちらの敵にも 4 のダメージ",
        run: ({ next }) =>
          expect(next.floor.enemies.map((e) => e.hp)).toEqual([26, 26]),
      },
      {
        desc: "体力で払う（最大体力 20 の 15% で 3 減る）",
        run: ({ alone }) => {
          expect(alone.hero.player.hp).toBe(17);
          expect(alone.hero.fullness).toBe(100);
        },
      },
    ],
  });

  specIt(spec, "roar.slow", {
    given: {
      desc: "Lv 7 の戦士で、見えている所に敵が 2 体いる",
      run: () => warrior(["########", "#@...r.#", "#....r.#", "########"], 7),
    },
    when: { desc: "雄叫びを使う", run: (s) => cast(s, "roar") },
    yields: {
      desc: "どちらの敵も鈍足になる",
      run: (next: GameState) =>
        expect(
          next.floor.enemies.every((e) => (e.conditions?.slow ?? 0) > 0),
        ).toBe(true),
    },
  });

  specIt(spec, "refuse.hp", {
    given: { desc: "体力 3 の戦士", run: () => warrior(LINE, 1, 3) },
    when: {
      desc: "最大体力の 15%（3）を使う渾身の一撃を使おうとする",
      run: (s) => cast(s, "smash"),
    },
    yields: {
      desc: "倒れてしまうので使えず、体力もターンも変わらない",
      run: (next: GameState) => {
        expect(next.log.at(-1)).toBe("体力が足りない。");
        expect(next.hero.player.hp).toBe(3);
        expect(next.turn).toBe(0);
      },
    },
  });
});
