import { parseTiled } from "@kaidan/dochu-core";
import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { spec } from "./spec";
import { transformParallax, transformTiles } from "./transform";

/** 横 100 マスの平らな面。1 列目に飾り（草むら）を置く */
const WIDTH = 100;
const STAGE = parseTiled({
  width: WIDTH,
  height: 14,
  tilewidth: 16,
  layers: [
    {
      type: "tilelayer",
      name: "地形",
      data: Array.from({ length: WIDTH * 14 }, (_, i) =>
        i >= WIDTH * 11 ? 1 : 0,
      ),
    },
    {
      type: "tilelayer",
      name: "飾り",
      data: Array.from({ length: WIDTH * 14 }, (_, i) =>
        i === WIDTH * 10 ? 9 : 0,
      ),
    },
  ],
});

describe("terrain", () => {
  specIt(spec, "tiles.visible", {
    given: { desc: "画面より広い面", run: () => STAGE },
    when: {
      desc: "画面に入るタイルを並べる",
      run: (stage) => transformTiles(stage, { camera: 0, width: 160 }),
    },
    yields: [
      {
        desc: "画面の外の列は並べない",
        run: (tiles) => {
          expect(Math.max(...tiles.map((t) => t.x))).toBeLessThanOrEqual(160);
          expect(tiles.filter((t) => t.sy === 0)).toHaveLength(11 * 3);
        },
      },
      {
        desc: "飾りを先に、地形を後に並べる",
        run: (tiles) => {
          expect(tiles[0]).toEqual({
            sx: 0,
            sy: 16,
            sw: 16,
            sh: 16,
            x: 0,
            y: 160,
          });
        },
      },
    ],
  });

  specIt(spec, "parallax", {
    given: { desc: "カメラが背景 1 枚より右にある", run: () => STAGE.map },
    when: {
      desc: "背景を流す",
      run: (map) => ({
        camera: 1300,
        sprites: transformParallax(map, {
          camera: 1300,
          factor: 0.5,
          width: 600,
        }),
      }),
    },
    yields: {
      desc: "画面の左端から右端まで、すき間なく背景が並ぶ",
      run: ({
        camera,
        sprites,
      }: {
        camera: number;
        sprites: { x: number; sw: number }[];
      }) => {
        const left = Math.min(...sprites.map((s) => s.x));
        const right = Math.max(...sprites.map((s) => s.x + s.sw));
        expect(left).toBeLessThanOrEqual(camera);
        expect(right).toBeGreaterThanOrEqual(camera + 600);
        sprites
          .slice(1)
          .forEach((s, i) => expect(s.x).toBe((sprites[i]?.x ?? 0) + 512));
      },
    },
  });
});
