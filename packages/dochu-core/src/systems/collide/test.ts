import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import type { Body, TileMap } from "../../domain/state/types.ts";
import { groundAhead, moveBody } from "./collide.ts";
import { spec } from "./spec.ts";

/** "#" を足場とする文字列から地形を作る（1 マス 16px） */
const mapOf = (rows: readonly string[]): TileMap => ({
  width: rows[0]?.length ?? 0,
  height: rows.length,
  tileSize: 16,
  tiles: rows.flatMap((r) => [...r].map((c) => (c === "#" ? 1 : 0))),
});

const body = (props: Partial<Body>): Body => ({
  x: 0,
  y: 0,
  w: 12,
  h: 24,
  vx: 0,
  vy: 0,
  onGround: false,
  ...props,
});

const repeat = (map: TileMap, start: Body, frames: number) =>
  Array.from({ length: frames }).reduce<Body>((b) => moveBody(map, b), start);

describe("collide", () => {
  specIt(spec, "land", {
    given: {
      desc: "地面の少し上を落ちている",
      run: () => ({
        map: mapOf(["....", "....", "....", "####"]),
        start: body({ x: 20, y: 22, vy: 3 }),
      }),
    },
    when: {
      desc: "1 フレーム動かす",
      run: ({ map, start }) => moveBody(map, start),
    },
    yields: [
      {
        desc: "地面の上に乗って止まる",
        run: (b: Body) => {
          expect(b.y + b.h).toBe(48);
          expect(b.vy).toBe(0);
        },
      },
      {
        desc: "着地した印が付く",
        run: (b) => {
          expect(b.onGround).toBe(true);
        },
      },
    ],
  });

  specIt(spec, "wall", {
    given: {
      desc: "壁に向かって走っている",
      run: () => ({
        map: mapOf(["...#", "...#", "####"]),
        start: body({ x: 10, y: 8, vx: 2 }),
      }),
    },
    when: {
      desc: "壁に届くまで動かす",
      run: ({ map, start }) => repeat(map, start, 30),
    },
    yields: {
      desc: "壁の手前で横の速さが 0 になる",
      run: (b: Body) => {
        expect(b.x + b.w).toBe(48);
        expect(b.vx).toBe(0);
      },
    },
  });

  specIt(spec, "ceiling", {
    given: {
      desc: "天井の下で跳び上がっている",
      run: () => ({
        map: mapOf(["####", "....", "....", "....", "####"]),
        start: body({ x: 20, y: 30, vy: -3 }),
      }),
    },
    when: {
      desc: "天井に届くまで動かす",
      run: ({ map, start }) => repeat(map, start, 10),
    },
    yields: {
      desc: "頭を天井に付けて上向きの速さが 0 になる",
      run: (b: Body) => {
        expect(b.y).toBe(16);
        expect(b.vy).toBe(0);
      },
    },
  });

  specIt(spec, "ledge.ahead", {
    given: {
      desc: "足場の端に立っている",
      run: () => ({
        map: mapOf(["....", "....", "##.."]),
        at: body({ x: 20, y: 8, onGround: true }),
      }),
    },
    when: {
      desc: "向いている先の足元を調べる",
      run: ({ map, at }) => ({
        right: groundAhead(map, at, 1),
        left: groundAhead(map, at, -1),
      }),
    },
    yields: [
      {
        desc: "端の外を向いていると足場がない",
        run: ({ right }) => {
          expect(right).toBe(false);
        },
      },
      {
        desc: "内側を向いていると足場がある",
        run: ({ left }) => {
          expect(left).toBe(true);
        },
      },
    ],
  });
});
