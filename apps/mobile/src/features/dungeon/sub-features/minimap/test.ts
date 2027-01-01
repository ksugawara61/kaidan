import type { Enemy, Floor } from "@kaidan/core";
import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { spec } from "./spec";
import { transformMinimap } from "./transform";

/** 横 7 × 縦 4 のマップ。# が壁、> が階段 */
const ROWS = ["#######", "#...###", "#......", "#.>.###"];
const WIDTH = 7;

const enemy = (id: number, x: number, y: number): Enemy => ({
  id,
  kind: "rat",
  energy: 0,
  pos: { x, y },
  hp: 5,
  maxHp: 5,
  atk: 1,
  def: 0,
});

/**
 * 左の部屋（x 1〜3・y 1〜3）を探索し終え、右へ延びる通路の端（x 6）だけまだ見ていない状態。
 * 見えているのは部屋だけ
 */
const game = (
  overrides: { floor?: Partial<Floor> } = {},
): Parameters<typeof transformMinimap>[0] => {
  const tiles = ROWS.join("")
    .split("")
    .map((c) => (c === "#" ? "wall" : c === ">" ? "stairs" : "floor"));
  const index = (x: number, y: number) => y * WIDTH + x;
  return {
    floor: {
      map: { width: WIDTH, height: ROWS.length, tiles },
      explored: tiles.map((_, i) => i !== index(6, 2)),
      visible: tiles.map((_, i) => i % WIDTH <= 3),
      rooms: [{ x: 1, y: 1, w: 3, h: 3 }],
      enemies: [],
      items: [],
      traps: [],
      goldPiles: [],
      materialPiles: [],
      ...overrides.floor,
    },
    hero: {
      player: { id: 0, pos: { x: 2, y: 2 }, hp: 10, maxHp: 10, atk: 2, def: 1 },
      facing: "down",
      level: 1,
      xp: 0,
      fullness: 100,
      maxFullness: 100,
    },
  };
};

describe("dungeon-minimap", () => {
  specIt(spec, "minimap.areas", {
    given: {
      desc: "部屋を探索し終え、そこから延びる通路を途中まで見ている",
      run: () => game(),
    },
    when: {
      desc: "ミニマップに描く床を決める",
      run: (g) => transformMinimap(g),
    },
    yields: [
      {
        desc: "部屋は 1 つの四角にまとまる",
        run: (v) =>
          expect([v.areaX[0], v.areaY[0], v.areaW[0], v.areaH[0]]).toEqual([
            1, 1, 3, 3,
          ]),
      },
      {
        desc: "通路は見たところまでだけ描き、壁と探索していないマスは描かない",
        run: (v) =>
          expect({ x: v.areaX, y: v.areaY, w: v.areaW, h: v.areaH }).toEqual({
            x: [1, 4],
            y: [1, 2],
            w: [3, 2],
            h: [3, 1],
          }),
      },
    ],
  });

  specIt(spec, "minimap.marks", {
    given: {
      desc: "探索済みのマスに階段と道具、まだ見ていないマスにお金があり、見えている敵と見えていない敵がいる",
      run: () =>
        game({
          floor: {
            items: [
              {
                pos: { x: 1, y: 1 },
                item: { id: 9, kind: "bread", count: 1, plus: 0 },
              },
            ],
            goldPiles: [{ pos: { x: 6, y: 2 }, amount: 30 }],
            enemies: [enemy(1, 3, 1), enemy(2, 5, 2)],
          },
        }),
    },
    when: {
      desc: "ミニマップに描く印を決める",
      run: (g) => transformMinimap(g),
    },
    yields: [
      {
        desc: "階段・探索済みのマスの道具・見えている敵・自分の印が、この順に並ぶ",
        run: (v) =>
          expect(v.markKind).toEqual(["stairs", "item", "enemy", "player"]),
      },
      {
        desc: "まだ見ていないマスのお金と、見えていない敵の印はない",
        run: (v) =>
          expect(v.markX.map((x, i) => [x, v.markY[i]])).toEqual([
            [2, 3],
            [1, 1],
            [3, 1],
            [2, 2],
          ]),
      },
    ],
  });
});
