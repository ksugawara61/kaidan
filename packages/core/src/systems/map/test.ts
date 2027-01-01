import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import {
  add,
  DIRS,
  index,
  isWalkable,
} from "../../domain/game/shared/grid/index.ts";
import type { FloorMap, Pos, Tile } from "../../domain/game/types.ts";
import { createRng } from "../../domain/shared/rng/index.ts";
import { generateArena } from "./arena.ts";
import { routeCorridor } from "./corridor.ts";
import { generateFloor, type Room } from "./mapgen.ts";
import { spec } from "./spec.ts";

/** start から 4 方向に歩けるマスの添字 */
const reachable = (map: FloorMap, start: Pos): Set<number> => {
  const seen = new Set([index(map, start)]);
  const queue = [start];
  for (let p = queue.shift(); p; p = queue.shift()) {
    for (const d of Object.values(DIRS)) {
      const n = add(p, d);
      if (isWalkable(map, n) && !seen.has(index(map, n))) {
        seen.add(index(map, n));
        queue.push(n);
      }
    }
  }
  return seen;
};

/** (x, y) を左上とする 2×2 が 1 つの部屋に収まるか */
const insideRoom = (rooms: readonly Room[], x: number, y: number): boolean =>
  rooms.some(
    (r) => x >= r.x && y >= r.y && x + 1 < r.x + r.w && y + 1 < r.y + r.h,
  );

/** 部屋の内側に収まらない 2×2 の床の左上の座標 */
const wideBlocks = (map: FloorMap, rooms: readonly Room[]): Pos[] => {
  const floor = (x: number, y: number) => isWalkable(map, { x, y });
  const blocks: Pos[] = [];
  for (let y = 0; y < map.height - 1; y++) {
    for (let x = 0; x < map.width - 1; x++) {
      const wide =
        floor(x, y) &&
        floor(x + 1, y) &&
        floor(x, y + 1) &&
        floor(x + 1, y + 1);
      if (wide && !insideRoom(rooms, x, y)) blocks.push({ x, y });
    }
  }
  return blocks;
};

const SEEDS = Array.from({ length: 50 }, (_, i) => i * 7919 + 1);

describe("map", () => {
  specIt(spec, "same-seed", {
    when: {
      desc: "同じシードで 2 回マップを作る",
      run: () =>
        [generateFloor(createRng(99)), generateFloor(createRng(99))] as const,
    },
    yields: { desc: "同じマップになる", run: ([a, b]) => expect(a).toEqual(b) },
  });

  specIt(spec, "connected", {
    given: {
      desc: "さまざまなシードでマップを作った",
      run: () => SEEDS.map((seed) => generateFloor(createRng(seed))),
    },
    when: {
      desc: "開始地点から歩けるマスをたどる",
      run: (floors) =>
        floors.map((f) => ({ floor: f, seen: reachable(f.map, f.start) })),
    },
    yields: [
      {
        desc: "階段にたどり着ける",
        run: (results) => {
          for (const { floor, seen } of results) {
            expect(seen.has(index(floor.map, floor.stairs))).toBe(true);
          }
        },
      },
      {
        desc: "すべての床につながっている",
        run: (results) => {
          for (const { floor, seen } of results) {
            const walkable = floor.map.tiles.filter((t) => t !== "wall").length;
            expect(seen.size).toBe(walkable);
          }
        },
      },
    ],
  });

  specIt(spec, "rooms-in-bounds", {
    when: {
      desc: "マップを作る",
      run: () => SEEDS.map((s) => generateFloor(createRng(s))),
    },
    yields: {
      desc: "どの部屋も外周の壁より内側にある",
      run: (floors) => {
        for (const { map, rooms } of floors) {
          for (const r of rooms) {
            expect(r.x).toBeGreaterThanOrEqual(1);
            expect(r.y).toBeGreaterThanOrEqual(1);
            expect(r.x + r.w).toBeLessThanOrEqual(map.width - 1);
            expect(r.y + r.h).toBeLessThanOrEqual(map.height - 1);
          }
        }
      },
    },
  });

  specIt(spec, "corridor-width", {
    given: {
      desc: "さまざまなシードでマップを作った",
      run: () =>
        Array.from({ length: 300 }, (_, i) => generateFloor(createRng(i + 1))),
    },
    when: {
      desc: "部屋の外の床を 2×2 ずつ見る",
      run: (floors) => floors.flatMap((f) => wideBlocks(f.map, f.rooms)),
    },
    yields: {
      desc: "どこも 2×2 の床にならない（通路は 1 マス幅で、部屋の壁沿いにもくっつかない）",
      run: (blocks) => expect(blocks).toEqual([]),
    },
  });

  specIt(spec, "corridor-forced", {
    given: {
      desc: "床が 2×2 にならずには通れない場所がある",
      // 内側 2×2 のうち 3 マスが床。残りの 1 マスを掘るしかない
      run: () => ({
        width: 4,
        height: 4,
        tiles: [..."####", ..."#..#", ..."#.##", ..."####"].map(
          (c) => (c === "#" ? "wall" : "floor") as Tile,
        ),
      }),
    },
    when: {
      desc: "通路の経路を探す",
      run: (grid) => routeCorridor(grid, { x: 1, y: 1 }, { x: 2, y: 2 }, true),
    },
    yields: {
      desc: "2×2 になっても、つなぐことを優先する",
      run: (path: Pos[]) => expect(path.at(-1)).toEqual({ x: 2, y: 2 }),
    },
  });

  specIt(spec, "arena", {
    when: { desc: "最下階のマップを作る", run: generateArena },
    yields: [
      {
        desc: "床は 16 × 10 の部屋 1 つだけで、階段はない",
        run: ({ map, room }) => {
          expect(map.tiles.filter((t) => t === "floor")).toHaveLength(160);
          expect(map.tiles).not.toContain("stairs");
          expect([room.w, room.h]).toEqual([16, 10]);
        },
      },
      {
        desc: "プレイヤーは部屋の左の端、ボスの 2 × 2 は部屋の右の奥に収まる",
        run: ({ map, room, start, lair }) => {
          expect(start.x).toBe(room.x + 1);
          const cells = [0, 1].flatMap((dy) =>
            [0, 1].map((dx) => ({ x: lair.x + dx, y: lair.y + dy })),
          );
          for (const c of cells)
            expect(map.tiles[c.y * map.width + c.x]).toBe("floor");
          expect(lair.x + 1).toBeLessThan(room.x + room.w - 1);
        },
      },
    ],
  });
});
