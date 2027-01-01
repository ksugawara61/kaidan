import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { freshBoss } from "../../domain/game/sub-domains/floor/sub-domains/boss/index.ts";
import type { BossState } from "../../domain/game/sub-domains/floor/sub-domains/boss/types.ts";
import type { Enemy } from "../../domain/game/sub-domains/floor/sub-domains/enemy/types.ts";
import type { EnemyKind, GameState } from "../../domain/game/types.ts";
import type { Rng } from "../../domain/shared/rng/index.ts";
import { fixture } from "../turn/fixture.ts";
import { step } from "../turn/index.ts";
import { type BossTurn, bossTurn } from "./index.ts";
import { spec } from "./spec.ts";

/** いつも小さいほうを返す乱数（大技はいつも出す） */
const LOW: Rng = {
  next: () => 0,
  int: (min) => min,
  pick: (xs) => xs[0] as never,
  state: () => 1,
};
const ctx = { rng: LOW, armor: 0 };

/** 岩角の洞の最下階。kind のボス（"B" の位置）と、戦いの状態 fight */
const arena = (
  rows: readonly string[],
  over: { kind?: EnemyKind; fight?: Partial<BossState>; hp?: number } = {},
): GameState => {
  const base = fixture(rows, { playerHp: 200 });
  return {
    ...base,
    hero: { ...base.hero, player: { ...base.hero.player, maxHp: 200 } },
    dungeon: "shallow",
    depth: 5,
    floor: {
      ...base.floor,
      boss: { ...freshBoss(), ...over.fight },
      enemies: base.floor.enemies.map((e) => ({
        ...e,
        kind: over.kind ?? e.kind,
        ...(over.hp === undefined ? {} : { hp: over.hp }),
      })),
    },
  };
};

const bossOf = (s: GameState): Enemy => {
  const boss = s.floor.enemies[0];
  if (!boss) throw new Error("ボスがいない");
  return boss;
};

const turn = (s: GameState): BossTurn => bossTurn(s, ctx, bossOf(s));

const ROW = [
  "##############",
  "#............#",
  "#.@.......B..#",
  "#............#",
  "#............#",
  "##############",
];
const OFF_ROW = [
  "##############",
  "#............#",
  "#.........B..#",
  "#............#",
  "#.@..........#",
  "##############",
];
const WIDE = [
  "######################",
  "#....................#",
  "#.@...............B..#",
  "#....................#",
  "######################",
];
const NEAR = [
  "##########",
  "#........#",
  "#....B...#",
  "#........#",
  "#...@....#",
  "#........#",
  "##########",
];
const FAR = [
  "############",
  "#..........#",
  "#.......B..#",
  "#..........#",
  "#....@.....#",
  "#..........#",
  "############",
];

describe("fight", () => {
  specIt(spec, "charge.warn", {
    given: {
      desc: "岩角の獣と同じ段の離れた所にプレイヤーがいて、大技を出せる",
      run: () => arena(ROW),
    },
    when: { desc: "ボスの手番", run: turn },
    yields: [
      {
        desc: "突進を予告し、プレイヤーのマスを含む 2 マス幅の道すじが赤くなる",
        run: ({ state }) => {
          const t = state.floor.boss?.telegraph;
          expect(t?.move).toBe("charge");
          expect(t?.cells).toContainEqual({ x: 2, y: 2 });
          expect(t?.cells).toContainEqual({ x: 2, y: 3 });
        },
      },
      {
        desc: "その回は殴りも近づきもしない",
        run: ({ state, done }) => {
          expect(done).toBe(true);
          expect(bossOf(state).pos).toEqual({ x: 10, y: 2 });
        },
      },
      {
        desc: "身構えたことがログに出る",
        run: ({ state }) =>
          expect(state.log).toContain("岩角の獣が身を低くして構えた！"),
      },
    ],
  });

  specIt(spec, "charge.hit", {
    given: {
      desc: "突進の予告中で、プレイヤーが道すじに残っている",
      run: () => turn(arena(ROW)).state,
    },
    when: { desc: "ボスの手番", run: (s: GameState) => turn(s).state },
    yields: [
      {
        desc: "プレイヤーの手前まで突っ込み、大きなダメージを与える",
        run: (next) => {
          expect(bossOf(next).pos.x).toBe(3);
          expect(next.hero.player.hp).toBeLessThanOrEqual(200 - 10);
        },
      },
      {
        desc: "予告は消え、次の大技まで間があく",
        run: (next) => {
          expect(next.floor.boss?.telegraph).toBeUndefined();
          expect(next.floor.boss?.cooldown).toBe(3);
        },
      },
    ],
  });

  specIt(spec, "charge.miss", {
    given: {
      desc: "突進の予告中で、プレイヤーが道すじの外へよけた",
      run: () => ({
        ...turn(arena(ROW)).state,
        hero: {
          ...turn(arena(ROW)).state.hero,
          player: arena(OFF_ROW).hero.player,
        },
      }),
    },
    when: { desc: "ボスの手番", run: (s: GameState) => turn(s).state },
    yields: [
      {
        desc: "壁の手前まで突っ込んで激突する",
        run: (next) => {
          expect(bossOf(next).pos.x).toBe(1);
          expect(next.log).toContain("岩角の獣は壁に激突した！");
          expect(next.hero.player.hp).toBe(200);
        },
      },
      {
        desc: "2 手動けない（隙）",
        run: (next) => expect(next.floor.boss?.stunned).toBe(2),
      },
    ],
  });

  specIt(spec, "stun", {
    given: {
      desc: "隙のあるボスの隣にプレイヤーがいる",
      run: () => arena(NEAR, { fight: { stunned: 2 } }),
    },
    when: { desc: "ボスの手番", run: turn },
    yields: [
      {
        desc: "殴ってこない",
        run: ({ state, done }) => {
          expect(done).toBe(true);
          expect(state.hero.player.hp).toBe(200);
        },
      },
      {
        desc: "隙が 1 減る",
        run: ({ state }) => expect(state.floor.boss?.stunned).toBe(1),
      },
    ],
  });

  specIt(spec, "sweep.area", {
    given: {
      desc: "灰の竜の隣にプレイヤーがいる",
      run: () => arena(NEAR, { kind: "ash-dragon" }),
    },
    when: { desc: "ボスが大技を予告する", run: turn },
    yields: {
      desc: "なぎ払いで、2 × 2 の周り 1 マスの 12 マスが赤くなる",
      run: ({ state }: BossTurn) => {
        expect(state.floor.boss?.telegraph?.move).toBe("sweep");
        expect(state.floor.boss?.telegraph?.cells).toHaveLength(12);
      },
    },
  });

  specIt(spec, "sweep.miss", {
    given: {
      desc: "なぎ払いの予告中で、プレイヤーが周りの 1 マスの外へよけた",
      run: () => {
        const warned = turn(arena(NEAR, { kind: "ash-dragon" })).state;
        const pos = { x: 1, y: 5 };
        return {
          ...warned,
          hero: { ...warned.hero, player: { ...warned.hero.player, pos } },
        };
      },
    },
    when: { desc: "ボスの手番", run: (s: GameState) => turn(s).state },
    yields: {
      desc: "空を切り、2 手動けない（近づき直して殴れる）",
      run: (next) => {
        expect(next.hero.player.hp).toBe(200);
        expect(next.floor.boss?.stunned).toBe(2);
      },
    },
  });

  specIt(spec, "chase", {
    given: {
      desc: "起きたボスが、プレイヤーの視界（8 マス）より遠くにいる",
      run: () => arena(WIDE, { fight: { cooldown: 99 } }),
    },
    when: {
      desc: "1 ターン待つ",
      run: (s: GameState) => step(s, { type: "wait" }).state,
    },
    yields: {
      desc: "ボスは止まらず、プレイヤーへ近づく",
      run: (next) => expect(bossOf(next).pos.x).toBeLessThan(18),
    },
  });

  specIt(spec, "breath.windup", {
    given: {
      desc: "灰の竜の 3 マス前にプレイヤーがいる",
      run: () => arena(FAR, { kind: "ash-dragon" }),
    },
    when: {
      desc: "ボスが火の息を予告し、2 回手番が来る",
      run: (s: GameState) => {
        const warned = turn(s).state;
        const first = turn(warned).state;
        return { warned, first, second: turn(first).state };
      },
    },
    yields: [
      {
        desc: "前へ扇形に広がるマスが赤くなる",
        run: ({ warned }) => {
          const t = warned.floor.boss?.telegraph;
          expect(t?.move).toBe("breath");
          expect(t?.cells).toContainEqual({ x: 5, y: 4 });
          expect(t?.cells).not.toContainEqual({ x: 10, y: 1 });
        },
      },
      {
        desc: "1 回目の手番では放たず、2 回目の手番で放つ",
        run: ({ first, second }) => {
          expect(first.hero.player.hp).toBe(200);
          expect(first.floor.boss?.telegraph?.wait).toBe(1);
          expect(second.hero.player.hp).toBeLessThan(200);
          expect(second.floor.boss?.telegraph).toBeUndefined();
        },
      },
    ],
  });

  specIt(spec, "rage", {
    given: {
      desc: "体力が半分を切ったボス",
      run: () => arena(ROW, { hp: 50 }),
    },
    when: {
      desc: "ボスの手番",
      run: (s: GameState) => {
        const warned = turn(s).state;
        return { warned, after: turn(warned).state };
      },
    },
    yields: [
      {
        desc: "怒り、そのことがログに出る",
        run: ({ warned }) => {
          expect(warned.floor.boss?.enraged).toBe(true);
          expect(warned.log).toContain("岩角の獣は怒り狂った！");
        },
      },
      {
        desc: "大技を放ったあとの間が短くなる",
        run: ({ after }) => expect(after.floor.boss?.cooldown).toBe(1),
      },
    ],
  });
});
