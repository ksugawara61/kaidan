import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { fixture } from "#game/rules/turn/fixture.ts";
import { freshBoss } from "#game/sub-domains/floor/sub-domains/boss/index.ts";
import { occupies } from "#game/sub-domains/floor/sub-domains/enemy/footprint.ts";
import type { Enemy } from "#game/sub-domains/floor/sub-domains/enemy/types.ts";
import type { GameState, Pos } from "#game/types.ts";
import type { Rng } from "#shared/rng/index.ts";
import { bossTurn } from "../fight/index.ts";
import { canEscape, pounceCells, pounceLanding } from "./index.ts";
import { spec } from "./spec.ts";

/** rows の盤面で、B を苔の大蛙にする */
const lair = (rows: readonly string[]): GameState => {
  const base = fixture(rows);
  return {
    ...base,
    floor: {
      ...base.floor,
      enemies: base.floor.enemies.map((e) => ({ ...e, kind: "moss-toad" })),
    },
  };
};

const toadOf = (s: GameState): Enemy => {
  const boss = s.floor.enemies[0];
  if (!boss) throw new Error("ボスがいない");
  return boss;
};

/** プレイヤーの周り 3 × 3 のうち、床のマス */
const around = (s: GameState): Pos[] => pounceCells(s, toadOf(s));

const OPEN = [
  "##############",
  "#............#",
  "#..B.........#",
  "#............#",
  "#.....@......#",
  "#............#",
  "##############",
];
const FAR = [
  "##############",
  "#............#",
  "#B...........#",
  "#............#",
  "#..........@.#",
  "#............#",
  "##############",
];
const CORNER = [
  "##########",
  "#@.......#",
  "#........#",
  "#....B...#",
  "#........#",
  "##########",
];
const WALLSIDE = ["##########", "#........#", "#...@....#", "##########"];
/** 行き止まりの奥。外への出口（右）をボスの体がふさぐ */
const POCKET = ["#######", "#@.B..#", "###...#", "#######"];

/** いつも小さいほうを返す乱数（大技はいつも出す） */
const LOW: Rng = {
  next: () => 0,
  int: (min) => min,
  pick: (xs) => xs[0] as never,
  state: () => 1,
};

/** ボスの手番を 1 回 */
const turn = (s: GameState): GameState =>
  bossTurn(s, { rng: LOW, armor: 0 }, toadOf(s)).state;

/** 2 × 2 の体と p の間のマス数（隣なら 1） */
const gapTo = (toad: Enemy, p: Pos): number =>
  Math.max(
    Math.max(toad.pos.x - p.x, p.x - (toad.pos.x + 1), 0),
    Math.max(toad.pos.y - p.y, p.y - (toad.pos.y + 1), 0),
  );

/** 苔の大蛙が飛びかかりを予告したところ。moved ならプレイヤーは右へ 2 歩よけている */
const pounced = (moved: boolean): GameState => {
  const base = lair(OPEN);
  const start = {
    ...base,
    hero: {
      ...base.hero,
      player: { ...base.hero.player, hp: 200, maxHp: 200 },
    },
    floor: { ...base.floor, boss: freshBoss() },
  };
  const warned = turn(start);
  const { player } = warned.hero;
  const pos = moved ? { x: player.pos.x + 2, y: player.pos.y } : player.pos;
  return { ...warned, hero: { ...warned.hero, player: { ...player, pos } } };
};

describe("leap", () => {
  specIt(spec, "pounce.cells", {
    given: {
      desc: "苔の大蛙から 3 マスと 7 マス離れた所にプレイヤーがいる",
      run: () => ({ near: lair(OPEN), far: lair(FAR) }),
    },
    when: {
      desc: "飛びかかりが来るマスを見る",
      run: ({ near, far }: { near: GameState; far: GameState }) => ({
        near: around(near),
        far: around(far),
        me: near.hero.player.pos,
      }),
    },
    yields: [
      {
        desc: "近ければプレイヤーの周り 3 × 3 の床が赤くなる",
        run: ({ near, me }) => {
          expect(near).toHaveLength(9);
          expect(near).toContainEqual(me);
        },
      },
      { desc: "遠ければ届かない", run: ({ far }) => expect(far).toEqual([]) },
    ],
  });

  specIt(spec, "pounce.escape", {
    given: {
      desc: "部屋の隅や壁ぎわに立ち、周りが飛びかかりの赤い床になった",
      run: () =>
        [CORNER, WALLSIDE, POCKET].map((rows) => {
          const s = lair(rows);
          const me = s.hero.player.pos;
          const cells = [-1, 0, 1].flatMap((dy) =>
            [-1, 0, 1].map((dx) => ({ x: me.x + dx, y: me.y + dy })),
          );
          return { s, cells };
        }),
    },
    when: {
      desc: "2 歩のうちに赤い床の外へ出られるかを見る",
      run: (cases: { s: GameState; cells: Pos[] }[]) =>
        cases.map(({ s, cells }) => ({
          two: canEscape(s, cells, 2),
          one: canEscape(s, cells, 1),
        })),
    },
    yields: [
      {
        desc: "隅でも壁ぎわでも出られる",
        run: ([corner, wall]) => {
          expect(corner?.two).toBe(true);
          expect(wall?.two).toBe(true);
        },
      },
      {
        desc: "1 歩しか歩けなければ出られない",
        run: ([corner]) => expect(corner?.one).toBe(false),
      },
      {
        desc: "ボスの体と壁で外へ出る道がふさがれていれば出られない",
        run: ([, , pocket]) => expect(pocket?.two).toBe(false),
      },
    ],
  });

  specIt(spec, "pounce.landing", {
    given: {
      desc: "プレイヤーが赤い床の真ん中から 2 歩よけた",
      run: () => {
        const s = lair(OPEN);
        const target = s.hero.player.pos;
        const moved = { x: target.x + 2, y: target.y };
        return {
          state: {
            ...s,
            hero: { ...s.hero, player: { ...s.hero.player, pos: moved } },
          },
          target,
        };
      },
    },
    when: {
      desc: "苔の大蛙が予告した所へ着地する",
      run: ({ state, target }: { state: GameState; target: Pos }) => ({
        toad: {
          ...toadOf(state),
          pos: pounceLanding(state, toadOf(state), target),
        },
        target,
        me: state.hero.player.pos,
      }),
    },
    yields: [
      {
        desc: "2 × 2 の体で予告した真ん中のマスを覆う",
        run: ({ toad, target }) => expect(occupies(toad, target)).toBe(true),
      },
      {
        desc: "よけたプレイヤーとは重ならない",
        run: ({ toad, me }) => expect(occupies(toad, me)).toBe(false),
      },
    ],
  });

  specIt(spec, "pounce.hit", {
    given: {
      desc: "苔の大蛙が飛びかかりを予告し、プレイヤーが赤い床に残っている",
      run: () => pounced(false),
    },
    when: {
      desc: "ボスの手番を 2 回",
      run: (s: GameState) => {
        const first = turn(s);
        return { first, next: turn(first) };
      },
    },
    yields: [
      {
        desc: "1 回目は溜めるだけで、2 回目に跳んで大きなダメージを与える",
        run: ({ first, next }) => {
          expect(first.hero.player.hp).toBe(200);
          expect(first.floor.boss?.telegraph?.move).toBe("pounce");
          expect(next.hero.player.hp).toBeLessThanOrEqual(200 - 10);
          expect(next.floor.boss?.telegraph).toBeUndefined();
        },
      },
      {
        desc: "プレイヤーの隣に着地する",
        run: ({ next }) =>
          expect(gapTo(toadOf(next), next.hero.player.pos)).toBe(1),
      },
    ],
  });

  specIt(spec, "pounce.miss", {
    given: {
      desc: "苔の大蛙が飛びかかりを予告し、プレイヤーが 2 歩よけた",
      run: () => pounced(true),
    },
    when: {
      desc: "ボスの手番を 2 回",
      run: (s: GameState) => ({ before: s, next: turn(turn(s)) }),
    },
    yields: [
      {
        desc: "予告した所へ着地して、痛手はない",
        run: ({ before, next }) => {
          const target = before.floor.boss?.telegraph?.target;
          expect(target && occupies(toadOf(next), target)).toBe(true);
          expect(next.hero.player.hp).toBe(200);
          expect(next.log).toContain("苔の大蛙は着地でよろけた！");
        },
      },
      {
        desc: "着地でよろけて 2 手動けない（隙）",
        run: ({ next }) => expect(next.floor.boss?.stunned).toBe(2),
      },
    ],
  });
});
