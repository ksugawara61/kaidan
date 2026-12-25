import type { GameState, Pos, Tile } from "@kaidan/core";
import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { spec } from "./spec";
import {
  type BoardView,
  transformBoard,
  transformCamera,
  transformHud,
  transformSprite,
  transformSwipe,
  transformTileColor,
} from "./transform";

const map = { width: 40, height: 28 };
/** 表示範囲（transform.ts の VIEW）の大きさ */
const VIEW = { cols: 15, rows: 21 };

const swipe = (translationX: number, translationY: number) =>
  transformSwipe({ translationX, translationY });

describe("dungeon", () => {
  specIt(spec, "hud.level", {
    given: {
      desc: "レベルが上がって経験値がたまっている",
      run: () => ({
        depth: 4,
        turn: 120,
        player: {
          id: 0,
          pos: { x: 1, y: 1 },
          hp: 18,
          maxHp: 28,
          atk: 6,
          def: 2,
        },
        level: 3,
        xp: 12,
        log: ["レベル 3 に上がった！"],
      }),
    },
    when: {
      desc: "HUD に出す数値を取り出す",
      run: (game) => transformHud(game, { nextXp: 30 }),
    },
    yields: [
      {
        desc: "レベルと、今の経験値・次のレベルに要る経験値が並ぶ",
        run: (hud) =>
          expect(hud).toMatchObject({
            level: 3,
            xp: 12,
            nextXp: 30,
            hp: 18,
            maxHp: 28,
          }),
      },
      {
        desc: "攻撃力と防御力が並ぶ",
        run: (hud) => expect(hud).toMatchObject({ atk: 6, def: 2 }),
      },
    ],
  });

  specIt(spec, "swipe.direction", {
    when: {
      desc: "縦か横にスワイプする",
      run: () => [swipe(80, 10), swipe(-80, 30), swipe(5, 60), swipe(-20, -90)],
    },
    yields: {
      desc: "移動量の大きい向きに 1 マス進む操作になる",
      run: (dirs) => expect(dirs).toEqual(["right", "left", "down", "up"]),
    },
  });

  specIt(spec, "swipe.short", {
    when: { desc: "ごく短くスワイプする", run: () => swipe(10, -12) },
    yields: {
      desc: "移動の操作にならない",
      run: (dir) => expect(dir).toBeUndefined(),
    },
  });

  specIt(spec, "camera.center", {
    given: {
      desc: "プレイヤーがマップの中ほどにいる",
      run: (): Pos => ({ x: 20, y: 14 }),
    },
    when: {
      desc: "表示範囲を決める",
      run: (player) => transformCamera(player, map),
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
      run: (): Pos[] => [
        { x: 0, y: 0 },
        { x: 39, y: 27 },
      ],
    },
    when: {
      desc: "表示範囲を決める",
      run: (players) => players.map((p) => transformCamera(p, map)),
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
      run: (): Pick<
        GameState,
        "map" | "visible" | "explored" | "player" | "enemies"
      > => {
        const tiles: Tile[] = Array.from(
          { length: map.width * map.height },
          () => "floor",
        );
        // 左上の 3 × 3 マスだけ探索済み
        const explored = tiles.map(
          (_, i) => i % map.width < 3 && Math.floor(i / map.width) < 3,
        );
        return {
          map: { ...map, tiles },
          visible: explored.map(() => false),
          explored,
          player: {
            id: 0,
            pos: { x: 0, y: 0 },
            hp: 1,
            maxHp: 1,
            atk: 1,
            def: 0,
          },
          enemies: [],
        };
      },
    },
    when: {
      desc: "描くマスを並べる",
      run: (game) =>
        transformBoard(game, {
          width: VIEW.cols * 20,
          height: VIEW.rows * 20,
        }),
    },
    yields: [
      {
        desc: "表示範囲の中のマスだけが並ぶ",
        run: (board: BoardView) => {
          for (const c of board.cells) {
            expect(c.x).toBeLessThan(board.width);
            expect(c.y).toBeLessThan(board.height);
          }
        },
      },
      {
        desc: "未探索のマスは並ばない",
        run: (board: BoardView) => expect(board.cells).toHaveLength(9),
      },
    ],
  });

  specIt(spec, "view.fit", {
    given: {
      desc: "盤面に使える領域が、表示範囲の比率より横長",
      run: () => ({ width: 800, height: VIEW.rows * 20 }),
    },
    when: {
      desc: "描くマスを並べる",
      run: (area) =>
        transformBoard(
          {
            map: { ...map, tiles: [] },
            visible: [],
            explored: [],
            player: {
              id: 0,
              pos: { x: 0, y: 0 },
              hp: 1,
              maxHp: 1,
              atk: 1,
              def: 0,
            },
            enemies: [],
          },
          area,
        ),
    },
    yields: {
      desc: "盤面が領域の高さに収まる",
      run: (board: BoardView) =>
        expect(board).toMatchObject({
          width: VIEW.cols * 20,
          height: VIEW.rows * 20,
        }),
    },
  });

  specIt(spec, "tile.memory", {
    when: {
      desc: "マスの色を決める",
      run: () => ({
        lit: transformTileColor("floor", { visible: true, explored: true }),
        remembered: transformTileColor("floor", {
          visible: false,
          explored: true,
        }),
        unknown: transformTileColor("floor", {
          visible: false,
          explored: false,
        }),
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

  specIt(spec, "sprite.clip", {
    when: {
      desc: "キャラクターの絵を盤面のマスに置く",
      // 13 番は 2 行目（row 1）の 2 列目（col 1）。マスは 32px なので絵は 2 倍に拡大される
      // 表示範囲の (2, 3) のマスは左上が (64, 96) px
      run: () => transformSprite({ x: 2, y: 3 }, { sprite: 13, size: 32 }),
    },
    yields: [
      {
        desc: "見える範囲がちょうどそのマスになる",
        run: ({ clip }) =>
          expect(clip).toEqual({ x: 64, y: 96, width: 32, height: 32 }),
      },
      {
        desc: "画像の中のその絵が、マスにぴったり重なる",
        run: ({ image }) => {
          expect(image).toEqual({ x: 32, y: 64, width: 384, height: 352 });
        },
      },
    ],
  });
});
