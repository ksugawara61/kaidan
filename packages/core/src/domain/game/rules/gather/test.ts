import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { samePos, tileAt } from "#game/shared/grid/index.ts";
import type { GameState, Pos } from "#game/types.ts";
import { createRng } from "#shared/rng/index.ts";
import { roomAt } from "#systems/fov/vision.ts";
import { advance, fixture, withOver } from "../turn/fixture.ts";
import { type BuiltFloor, buildFloor } from "../turn/floor.ts";
import { newGame } from "../turn/start.ts";
import { spec } from "./spec.ts";

const SEEDS = Array.from({ length: 200 }, (_, i) => i + 1);

const PLAYER = { id: 0, hp: 10, maxHp: 10, atk: 2, def: 1 };

/** 素材と同じマスにあってはいけない物の場所 */
const othersOf = (s: BuiltFloor): Pos[] => [
  s.player.pos,
  ...s.items.map((f) => f.pos),
  ...s.goldPiles.map((p) => p.pos),
  ...s.traps.map((t) => t.pos),
];

describe("gather", () => {
  specIt(spec, "scatter.floor", {
    when: {
      desc: "たくさんのシードで道中の階を作る",
      run: () =>
        SEEDS.map((seed) =>
          buildFloor(createRng(seed), 1 + (seed % 10), PLAYER, {
            firstId: 1,
            dungeon: "deep",
          }),
        ),
    },
    yields: [
      {
        desc: "床に獣の骨か鉄くずが落ちている階がある",
        run: (games) => {
          const kinds = games.flatMap((g) =>
            g.materialPiles.map((p) => p.kind),
          );
          expect(kinds).toContain("bone");
          expect(kinds).toContain("scrap");
          expect(new Set(kinds)).toEqual(new Set(["bone", "scrap"]));
        },
      },
      {
        desc: "階段・道具・お金・罠・開始地点と同じマスには置かない",
        run: (games) => {
          for (const g of games)
            for (const p of g.materialPiles) {
              expect(tileAt(g.map, p.pos)).not.toBe("wall");
              expect(tileAt(g.map, p.pos)).not.toBe("stairs");
              expect(othersOf(g).some((o) => samePos(o, p.pos))).toBe(false);
            }
        },
      },
      {
        desc: "店の部屋には置かない",
        run: (games) => {
          const shops = games.filter((g) => g.shop);
          expect(shops.length).toBeGreaterThan(0);
          for (const g of shops) {
            const room = g.rooms[g.shop?.room ?? -1];
            const inShop = (p: Pos) =>
              !!room && roomAt([room], p) !== undefined;
            expect(g.materialPiles.some((p) => inShop(p.pos))).toBe(false);
          }
        },
      },
    ],
  });

  specIt(spec, "scatter.same-world", {
    when: {
      desc: "同じシードで 2 回始める",
      run: () => [newGame(7), newGame(7)] as const,
    },
    yields: {
      desc: "素材の置き場所も同じになる",
      run: ([a, b]) =>
        expect(a.floor.materialPiles).toEqual(b.floor.materialPiles),
    },
  });

  specIt(spec, "scatter.lair", {
    given: {
      desc: "岩角の洞の地下 4 階で階段の上にいる",
      run: (): GameState => ({
        ...fixture(["####", "#@>#", "####"]),
        dungeon: "shallow",
        depth: 4,
      }),
    },
    when: {
      desc: "最下階に降りる",
      run: (s: GameState) =>
        advance(advance(s, { type: "move", dir: "right" }), {
          type: "descend",
        }),
    },
    yields: {
      desc: "ボスの大部屋には素材が落ちていない",
      run: (next) => {
        expect(next.depth).toBe(5);
        expect(next.floor.materialPiles).toEqual([]);
      },
    },
  });

  specIt(spec, "pickup", {
    given: {
      desc: "獣の骨の隣にいる",
      run: (): GameState =>
        withOver(fixture(["#####", "#@..#", "#####"]), {
          bag: {
            materials: { bone: 1 },
          },
          floor: { materialPiles: [{ pos: { x: 2, y: 1 }, kind: "bone" }] },
        }),
    },
    when: {
      desc: "骨の上に歩く",
      run: (s: GameState) => ({
        before: s,
        next: advance(s, { type: "move", dir: "right" }),
      }),
    },
    yields: [
      {
        desc: "獣の骨が 1 つ増え、床の骨はなくなる",
        run: ({ next }) => {
          expect(next.bag.materials).toEqual({ bone: 2 });
          expect(next.floor.materialPiles).toEqual([]);
        },
      },
      {
        desc: "持ち物は増えない",
        run: ({ before, next }) =>
          expect(next.bag.inventory).toEqual(before.bag.inventory),
      },
      {
        desc: "拾ったことがログに出る",
        run: ({ next }) => expect(next.log).toContain("獣の骨を拾った。"),
      },
    ],
  });
});
