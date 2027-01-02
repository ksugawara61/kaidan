import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { fixture } from "#game/rules/turn/fixture.ts";
import { freshBoss } from "#game/sub-domains/floor/sub-domains/boss/index.ts";
import type { Enemy } from "#game/sub-domains/floor/sub-domains/enemy/types.ts";
import type { GameState, Pos } from "#game/types.ts";
import type { Rng } from "#shared/rng/index.ts";
import { bossTurn } from "../fight/index.ts";
import { icicleCells } from "./index.ts";
import { spec } from "./spec.ts";

/** いつも小さいほうを返す乱数（大技はいつも出す） */
const LOW: Rng = {
  next: () => 0,
  int: (min) => min,
  pick: (xs) => xs[0] as never,
  state: () => 1,
};

/** 突進の道すじから外れた所にプレイヤーがいる（氷柱落としだけが届く） */
const ROOM = [
  "##############",
  "#............#",
  "#.........B..#",
  "#............#",
  "#............#",
  "#............#",
  "#...@........#",
  "#............#",
  "#............#",
  "##############",
];
const FAR = [
  "################",
  "#..............#",
  "#...........B..#",
  "#..............#",
  "#..............#",
  "#..............#",
  "#.@............#",
  "#..............#",
  "################",
];

/** rows の盤面で、B を霜の大狼にする */
const den = (rows: readonly string[]): GameState => {
  const base = fixture(rows, { playerHp: 200 });
  return {
    ...base,
    hero: { ...base.hero, player: { ...base.hero.player, maxHp: 200 } },
    floor: {
      ...base.floor,
      boss: freshBoss(),
      enemies: base.floor.enemies.map((e) => ({ ...e, kind: "frost-wolf" })),
    },
  };
};

const wolfOf = (s: GameState): Enemy => {
  const boss = s.floor.enemies[0];
  if (!boss) throw new Error("ボスがいない");
  return boss;
};

const turn = (s: GameState): GameState =>
  bossTurn(s, { rng: LOW, armor: 0 }, wolfOf(s)).state;

/** プレイヤーを (dx, dy) だけ動かす */
const shifted = (s: GameState, dx: number, dy: number): GameState => {
  const { pos } = s.hero.player;
  const to: Pos = { x: pos.x + dx, y: pos.y + dy };
  return { ...s, hero: { ...s.hero, player: { ...s.hero.player, pos: to } } };
};

describe("icicles", () => {
  specIt(spec, "icicles.cells", {
    given: {
      desc: "霜の大狼から 6 マス以内にプレイヤーがいる",
      run: () => ({ near: den(ROOM), far: den(FAR) }),
    },
    when: {
      desc: "氷柱が落ちるマスを見る",
      run: ({ near, far }: { near: GameState; far: GameState }) => ({
        near: icicleCells(near, wolfOf(near)),
        far: icicleCells(far, wolfOf(far)),
        me: near.hero.player.pos,
      }),
    },
    yields: [
      {
        desc: "プレイヤーのマスと斜めの隣は落ち、縦横の隣は落ちない（2 マス以内の市松模様）",
        run: ({ near, me }) => {
          expect(near).toHaveLength(13);
          expect(near).toContainEqual(me);
          expect(near).toContainEqual({ x: me.x + 1, y: me.y + 1 });
          expect(near).not.toContainEqual({ x: me.x, y: me.y + 1 });
          expect(near).not.toContainEqual({ x: me.x - 1, y: me.y });
        },
      },
      {
        desc: "7 マス以上離れると届かない",
        run: ({ far }) => expect(far).toEqual([]),
      },
    ],
  });

  specIt(spec, "icicles.dodge", {
    given: {
      desc: "霜の大狼が氷柱落としを予告した",
      run: () => turn(den(ROOM)),
    },
    when: {
      desc: "縦に 1 歩、斜めに 1 歩それぞれ動いてから、ボスの手番",
      run: (warned: GameState) => ({
        warned,
        straight: turn(shifted(warned, 0, 1)),
        diagonal: turn(shifted(warned, 1, 1)),
      }),
    },
    yields: [
      {
        desc: "縦に動くと当たらない",
        run: ({ warned, straight }) => {
          expect(warned.floor.boss?.telegraph?.move).toBe("icicles");
          expect(straight.hero.player.hp).toBe(200);
          expect(straight.log).toContain("氷柱は床で砕けた。");
        },
      },
      {
        desc: "斜めに動くと当たって痛手を受ける",
        run: ({ diagonal }) =>
          expect(diagonal.hero.player.hp).toBeLessThan(200),
      },
      {
        desc: "外しても隙はできない",
        run: ({ straight }) => expect(straight.floor.boss?.stunned).toBe(0),
      },
    ],
  });
});
