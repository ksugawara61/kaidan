import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { add, DIRS, index, isWalkable } from "../../domain/grid/grid.ts";
import { createRng } from "../../domain/rng/rng.ts";
import type { FloorMap, Pos } from "../../domain/state/types.ts";
import { generateFloor } from "./mapgen.ts";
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
});
