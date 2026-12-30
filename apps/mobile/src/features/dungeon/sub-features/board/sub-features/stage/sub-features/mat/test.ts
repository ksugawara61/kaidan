import type { GameState } from "@kaidan/core";
import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { spec } from "./spec";
import { type MatView, transformMat } from "./transform";

/** 横 6 × 縦 5 の床。風呂敷は左上が (2, 1) の 3 × 3 */
const game = (
  seen: { explored: number[]; visible: number[] },
  shop = true,
): Pick<GameState, "shop" | "map" | "visible" | "explored"> => {
  const cells = Array.from({ length: 30 }, (_cell, i) => i);
  return {
    map: { width: 6, height: 5, tiles: cells.map(() => "floor") },
    explored: cells.map((i) => seen.explored.includes(i)),
    visible: cells.map((i) => seen.visible.includes(i)),
    ...(shop
      ? {
          shop: {
            room: 0,
            keeper: 1,
            angry: false,
            mat: { x: 2, y: 1, w: 3, h: 3 },
          },
        }
      : {}),
  };
};

describe("dungeon-mat", () => {
  specIt(spec, "mat.none", {
    given: {
      desc: "店がないか、風呂敷のマスをまだどれも見ていない",
      run: () => [
        game({ explored: [14], visible: [14] }, false),
        game({ explored: [0, 1], visible: [0] }),
      ],
    },
    when: {
      desc: "風呂敷を敷く所を決める",
      run: (games) => games.map(transformMat),
    },
    yields: {
      desc: "敷かない",
      run: (mats: (MatView | undefined)[]) =>
        expect(mats).toEqual([undefined, undefined]),
    },
  });

  specIt(spec, "mat.place", {
    given: {
      desc: "左上が (2, 1) の 3 × 3 の風呂敷があり、右下の 1 マスだけが見えている",
      // (4, 3) は 3 × 6 + 4 = 22
      run: () => game({ explored: [8, 22], visible: [22] }),
    },
    when: { desc: "風呂敷を敷く所を決める", run: transformMat },
    yields: {
      desc: "真ん中のマス (3, 2) を中心に一辺 3 で敷き、明るくする",
      run: (mat: MatView | undefined) =>
        expect(mat).toEqual({ x: 3, y: 2, size: 3, lit: true }),
    },
  });
});
