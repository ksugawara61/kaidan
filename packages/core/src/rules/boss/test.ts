import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { tileAt } from "../../domain/game/shared/grid/index.ts";
import { enemyCells } from "../../domain/game/sub-domains/floor/sub-domains/enemy/footprint.ts";
import type { Enemy } from "../../domain/game/sub-domains/floor/sub-domains/enemy/types.ts";
import type { GameState } from "../../domain/game/types.ts";
import { advance, fixture, testItem, withOver } from "../turn/fixture.ts";
import { step } from "../turn/index.ts";
import { summarizeBoss } from "./index.ts";
import { spec } from "./spec.ts";

const wait = { type: "wait" } as const;
const KNOCK = testItem("staff-knock", { count: 3 });
const RIGHT = { type: "move", dir: "right" } as const;
const stepRight = (s: GameState): GameState => advance(s, RIGHT);
const PIT = { pos: { x: 2, y: 1 }, kind: "pit", found: false } as const;

/** 岩角の洞の最下階（地下 5 階）にする。asleep ならボスを眠らせる */
type Over = { asleep?: boolean; bossHp?: number } & Parameters<
  typeof fixture
>[1];
const lair = (rows: readonly string[], over: Over = {}): GameState => {
  const base = fixture(rows, over);
  const enemies = base.floor.enemies.map((e) => ({
    ...e,
    ...(over.bossHp === undefined ? {} : { hp: over.bossHp }),
    ...(over.asleep ? { conditions: { sleep: 9999 } } : {}),
  }));
  // 大技は出さない（大技は rules/fight のテストで見る）
  const boss = { stunned: 0, cooldown: 99, enraged: false, resisted: {} };
  const floor = { boss, enemies };
  return withOver(base, { dungeon: "shallow", depth: 5, floor });
};

const bossOf = (s: GameState): Enemy | undefined => s.floor.enemies[0];

const OPEN = [
  "##############",
  "#............#",
  "#.@.......B..#",
  "#............#",
  "#............#",
  "##############",
];

const NEAR = [
  "##########",
  "#........#",
  "#........#",
  "#....B...#",
  "#........#",
  "#......@.#",
  "##########",
];

describe("boss", () => {
  specIt(spec, "wake.near", {
    given: {
      desc: "最下階で、眠っているボスから 4 マス離れている",
      run: () =>
        lair(["##########", "#.@...B..#", "#........#", "##########"], {
          asleep: true,
        }),
    },
    when: { desc: "ボスへ 1 歩近づく", run: stepRight },
    yields: [
      {
        desc: "ボスが目を覚ます",
        run: (next) => expect(bossOf(next)?.conditions?.sleep).toBeUndefined(),
      },
      {
        desc: "目を覚ましたことがログに出る",
        run: (next) => expect(next.log).toContain("岩角の獣が目を覚ました！"),
      },
    ],
  });

  specIt(spec, "wake.far", {
    given: {
      desc: "最下階で、眠っているボスから遠く離れている",
      run: () => lair(OPEN, { asleep: true }),
    },
    when: { desc: "その場で待つ", run: (s: GameState) => advance(s, wait) },
    yields: {
      desc: "ボスは眠ったまま動かない",
      run: (next) => {
        expect(bossOf(next)?.conditions?.sleep).toBeGreaterThan(0);
        expect(bossOf(next)?.pos).toEqual({ x: 10, y: 2 });
      },
    },
  });

  specIt(spec, "move.open", {
    given: {
      desc: "起きているボスが、開けた部屋の離れた所にいる",
      run: () => lair(OPEN),
    },
    when: { desc: "その場で待つ", run: (s: GameState) => advance(s, wait) },
    yields: [
      {
        desc: "ボスが 2 × 2 のまま 1 歩近づく",
        run: (next) => expect(bossOf(next)?.pos.x).toBe(9),
      },
      {
        desc: "占めるマスはどれも床",
        run: (next) => {
          const boss = bossOf(next);
          if (!boss) throw new Error("ボスがいない");
          for (const c of enemyCells(boss))
            expect(tileAt(next.floor.map, c)).toBe("floor");
        },
      },
    ],
  });

  specIt(spec, "move.narrow", {
    given: {
      desc: "起きているボスとプレイヤーのあいだが 1 マス幅の通路でしかつながっていない",
      run: () =>
        lair([
          "###########",
          "#...#.....#",
          "#.@.......#",
          "#...#..B..#",
          "#...#.....#",
          "###########",
        ]),
    },
    when: {
      desc: "何ターンか待つ",
      run: (s: GameState) =>
        Array.from({ length: 6 }).reduce<GameState>((a) => advance(a, wait), s),
    },
    yields: {
      desc: "ボスは通路にも壁にも入らず、手前で止まる",
      run: (next) => {
        const boss = bossOf(next);
        if (!boss) throw new Error("ボスがいない");
        expect(boss.pos.x).toBe(5);
        for (const c of enemyCells(boss))
          expect(tileAt(next.floor.map, c)).toBe("floor");
      },
    },
  });

  specIt(spec, "attack.any-cell", {
    given: {
      desc: "ボスの右下のマスの斜め下にいる",
      run: () => lair(NEAR, { asleep: true }),
    },
    when: {
      desc: "そのマスを攻撃する",
      run: (s: GameState) => advance(s, { type: "attack", dir: "up-left" }),
    },
    yields: {
      desc: "ボスの体力が減る",
      run: (next) => expect(bossOf(next)?.hp).toBeLessThan(120),
    },
  });

  specIt(spec, "attack.player", {
    given: {
      desc: "起きているボスの右下のマスの隣にいる",
      run: () => lair(NEAR),
    },
    when: { desc: "その場で待つ", run: (s: GameState) => advance(s, wait) },
    yields: {
      desc: "ボスに殴られて体力が減る",
      run: (next) => expect(next.hero.player.hp).toBeLessThan(20),
    },
  });

  specIt(spec, "clear", {
    given: {
      desc: "体力の残り少ないボスの隣にいる",
      run: () => lair(NEAR, { bossHp: 1 }),
    },
    when: {
      desc: "ボスを攻撃して倒す",
      run: (s: GameState) => advance(s, { type: "attack", dir: "up-left" }),
    },
    yields: [
      {
        desc: "冒険をやり遂げる",
        run: (next) => expect(next.status).toBe("cleared"),
      },
      {
        desc: "討ち取ったことがログに出る",
        run: (next) => expect(next.log).toContain("岩角の獣を討ち取った！"),
      },
      {
        desc: "それ以降の行動を受け付けない",
        run: (next) => expect(advance(next, wait)).toBe(next),
      },
    ],
  });

  specIt(spec, "sweep.once", {
    given: {
      desc: "戦士がボスの 2 マスと隣り合っている",
      run: () =>
        lair(
          [
            "#########",
            "#.......#",
            "#...B...#",
            "#..@....#",
            "#.......#",
            "#########",
          ],
          {
            progress: { job: "warrior", level: 4 },
          },
        ),
    },
    when: {
      desc: "なぎ払いを使う",
      run: (s: GameState) => step(s, { type: "skill", skill: "sweep" }).events,
    },
    yields: {
      desc: "ボスには 1 回だけ当たる",
      run: (events) =>
        expect(
          events.filter((e) => e.type === "damage" && e.target !== 0),
        ).toHaveLength(1),
    },
  });

  specIt(spec, "knock.immune", {
    given: {
      desc: "向いている先にボスがいて、吹き飛ばしの杖を持っている",
      run: () => lair(OPEN, { inventory: [KNOCK], facing: "right" }),
    },
    when: {
      desc: "杖を振る",
      run: (s: GameState) => advance(s, { type: "use", item: 100 }),
    },
    yields: [
      {
        desc: "ボスは飛ばずにその場にいる",
        run: (next) => expect(bossOf(next)?.pos.x).toBeGreaterThanOrEqual(9),
      },
      {
        desc: "ダメージは受ける",
        run: (next) => expect(bossOf(next)?.hp).toBeLessThan(120),
      },
    ],
  });

  specIt(spec, "pit.lair", {
    given: {
      desc: "岩角の洞の地下 4 階で、右隣に落とし穴がある",
      run: (): GameState =>
        withOver(fixture(["#####", "#@..#", "#####"]), {
          dungeon: "shallow",
          depth: 4,
          floor: { traps: [PIT] },
        }),
    },
    when: { desc: "落とし穴に落ちる", run: stepRight },
    yields: [
      {
        desc: "地下 5 階の大部屋の始まりの位置に落ちる",
        run: (next) => {
          expect(next.depth).toBe(5);
          const room = next.floor.rooms[0];
          expect(next.hero.player.pos.x).toBe((room?.x ?? 0) + 1);
        },
      },
      {
        desc: "そこから歩いて動ける",
        run: (next) =>
          expect(advance(next, RIGHT).hero.player.pos.x).toBe(
            next.hero.player.pos.x + 1,
          ),
      },
    ],
  });

  specIt(spec, "summary", {
    given: {
      desc: "最下階で眠っているボスと、倒したあとの状態",
      run: () => lair(NEAR, { asleep: true }),
    },
    when: {
      desc: "画面に出す値をまとめる",
      run: (s: GameState) => ({
        sleeping: summarizeBoss(s),
        gone: summarizeBoss({ ...s, floor: { ...s.floor, enemies: [] } }),
      }),
    },
    yields: [
      {
        desc: "眠っているうちはボスの名前と体力を、まだ起きていないとして出す",
        run: ({ sleeping }) =>
          // 壊した部位の印（broken）は domain/boss の part のテストで見る
          expect(sleeping).toMatchObject({
            name: "岩角の獣",
            hp: 120,
            maxHp: 120,
            awake: false,
            enraged: false,
            stunned: false,
          }),
      },
      {
        desc: "倒したあとはボスを出さない",
        run: ({ gone }) => expect(gone).toBeUndefined(),
      },
    ],
  });
});
