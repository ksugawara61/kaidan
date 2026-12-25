import type { Pos } from "@kaidan/core";
import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { spec } from "./spec";
import {
  cameraOrigin,
  swipeToDir,
  tileColor,
  VIEW,
  viewCells,
  type ViewCell,
} from "./transform";

const map = { width: 40, height: 28 };

describe("dungeon", () => {
  specIt(spec, "swipe.direction", {
    when: {
      desc: "縦か横にスワイプする",
      run: () => [
        swipeToDir(80, 10),
        swipeToDir(-80, 30),
        swipeToDir(5, 60),
        swipeToDir(-20, -90),
      ],
    },
    yields: {
      desc: "移動量の大きい向きに 1 マス進む操作になる",
      run: (dirs) => expect(dirs).toEqual(["right", "left", "down", "up"]),
    },
  });

  specIt(spec, "swipe.short", {
    when: { desc: "ごく短くスワイプする", run: () => swipeToDir(10, -12) },
    yields: {
      desc: "移動の操作にならない",
      run: (dir) => expect(dir).toBeUndefined(),
    },
  });

  specIt(spec, "camera.center", {
    given: {
      desc: "プレイヤーがマップの中ほどにいる",
      run: () => ({ x: 20, y: 14 }),
    },
    when: {
      desc: "表示範囲を決める",
      run: (player) => cameraOrigin(player, map),
    },
    yields: {
      desc: "プレイヤーが表示範囲の中央に来る",
      run: (origin: Pos, player: Pos) => {
        expect(player.x - origin.x).toBe(Math.floor(VIEW.cols / 2));
        expect(player.y - origin.y).toBe(Math.floor(VIEW.rows / 2));
      },
    },
  });

  specIt(spec, "camera.edge", {
    given: {
      desc: "プレイヤーがマップの端にいる",
      run: () => [
        { x: 0, y: 0 },
        { x: 39, y: 27 },
      ],
    },
    when: {
      desc: "表示範囲を決める",
      run: (players) => players.map((p) => cameraOrigin(p, map)),
    },
    yields: {
      desc: "表示範囲がマップの外にはみ出さない",
      run: (origins) => {
        expect(origins).toEqual([
          { x: 0, y: 0 },
          { x: map.width - VIEW.cols, y: map.height - VIEW.rows },
        ]);
      },
    },
  });

  specIt(spec, "view.cells", {
    given: {
      desc: "マップの一部だけを探索済み",
      run: () => {
        const tiles = Array.from(
          { length: map.width * map.height },
          () => "floor" as const,
        );
        // 左上の 3 × 3 マスだけ探索済み
        const explored = tiles.map(
          (_, i) => i % map.width < 3 && Math.floor(i / map.width) < 3,
        );
        return { tiles, explored };
      },
    },
    when: {
      desc: "描くマスを並べる",
      run: ({ tiles, explored }) =>
        viewCells(
          { ...map, tiles },
          explored.map(() => false),
          explored,
          { x: 0, y: 0 },
        ),
    },
    yields: [
      {
        desc: "表示範囲の中のマスだけが並ぶ",
        run: (cells: ViewCell[]) => {
          for (const c of cells) {
            expect(c.x).toBeLessThan(VIEW.cols);
            expect(c.y).toBeLessThan(VIEW.rows);
          }
        },
      },
      {
        desc: "未探索のマスは並ばない",
        run: (cells: ViewCell[]) => expect(cells).toHaveLength(9),
      },
    ],
  });

  specIt(spec, "tile.memory", {
    when: {
      desc: "マスの色を決める",
      run: () => ({
        lit: tileColor("floor", true, true),
        remembered: tileColor("floor", false, true),
        unknown: tileColor("floor", false, false),
      }),
    },
    yields: [
      {
        desc: "見えているマスは明るい色になる",
        run: ({ lit }) => expect(lit).toBe("#2b2d3a"),
      },
      {
        desc: "探索済みのマスは暗い色になる",
        run: ({ remembered }) => expect(remembered).toBe("#15161d"),
      },
      {
        desc: "未探索のマスは描かない",
        run: ({ unknown }) => expect(unknown).toBeUndefined(),
      },
    ],
  });
});
