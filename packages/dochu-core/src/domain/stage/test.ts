import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import type { Stage } from "../../domain/state/types.ts";
import { spec } from "./spec.ts";
import { parseTiled, type TiledMap } from "./tiled.ts";
import { solidAt } from "./tiles.ts";

const FLIPPED = 0x80000000;

const tiled = (): TiledMap => ({
  width: 3,
  height: 2,
  tilewidth: 16,
  layers: [
    { type: "imagelayer", name: "空" },
    { type: "tilelayer", name: "地形", data: [0, 0, 0, 1, 2 + FLIPPED, 1] },
    { type: "tilelayer", name: "飾り", data: [9, 0, 0, 0, 0, 0] },
    {
      type: "objectgroup",
      name: "置き物",
      objects: [
        { class: "player", x: 4, y: 0, width: 8, height: 16 },
        { type: "tanuki", x: 30, y: 16, width: 0, height: 0 },
        { class: "lantern", x: 0, y: 0, width: 16, height: 16 },
      ],
    },
  ],
});

describe("stage", () => {
  specIt(spec, "tiled.tiles", {
    given: { desc: "Tiled で作った面の JSON がある", run: tiled },
    when: { desc: "面として読む", run: (json) => parseTiled(json) },
    yields: {
      desc: "最初のタイル層の番号を、反転の印を外して地形にする",
      run: (stage: Stage) => {
        expect(stage.decor).toEqual([9, 0, 0, 0, 0, 0]);
        expect(stage.map).toEqual({
          width: 3,
          height: 2,
          tileSize: 16,
          tiles: [0, 0, 0, 1, 2, 1],
        });
      },
    },
  });

  specIt(spec, "tiled.spawns", {
    given: {
      desc: "オブジェクト層に主人公・敵・知らない種類の物が置いてある",
      run: tiled,
    },
    when: { desc: "面として読む", run: (json) => parseTiled(json) },
    yields: [
      {
        desc: "知っている種類だけを足元の位置で置き物にする",
        run: (stage) => {
          expect(stage.spawns).toEqual([
            { kind: "player", x: 8, y: 16 },
            { kind: "tanuki", x: 30, y: 16 },
          ]);
        },
      },
      {
        desc: "知らない種類は無視する",
        run: (stage) => {
          expect(stage.spawns.map((s) => s.kind)).not.toContain("lantern");
        },
      },
    ],
  });

  specIt(spec, "tiles.outside", {
    when: {
      desc: "面の外のタイルを調べる",
      run: () => parseTiled(tiled()).map,
    },
    yields: [
      {
        desc: "左右と上は足場として扱う",
        run: (map) => {
          expect(solidAt(map, -1, 5)).toBe(true);
          expect(solidAt(map, 48, 5)).toBe(true);
          expect(solidAt(map, 5, -1)).toBe(true);
        },
      },
      {
        desc: "下は穴として扱う",
        run: (map) => {
          expect(solidAt(map, 5, 32)).toBe(false);
        },
      },
    ],
  });
});
