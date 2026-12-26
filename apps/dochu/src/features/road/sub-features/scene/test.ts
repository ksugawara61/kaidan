import {
  type GameState,
  newGame,
  parseTiled,
  type Player,
  step,
  NO_INPUT,
} from "@kaidan/dochu-core";
import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { spec } from "./spec";
import {
  transformCamera,
  transformHeroFrame,
  transformScene,
  transformSlash,
  transformSprite,
} from "./transform";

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
    {
      type: "objectgroup",
      name: "置き物",
      objects: [
        { class: "player", x: 40, y: 176, width: 0, height: 0 },
        { class: "goal", x: 1560, y: 176, width: 0, height: 0 },
      ],
    },
  ],
});

/** 地面に降ろしてから始める */
const standing = (): GameState =>
  Array.from({ length: 10 }).reduce<GameState>(
    (s) => step(STAGE, s, NO_INPUT),
    newGame(STAGE),
  );

const at = (patch: Partial<Player>): GameState => {
  const s = standing();
  return { ...s, player: { ...s.player, ...patch } };
};

describe("scene", () => {
  specIt(spec, "hero.frame", {
    given: {
      desc: "主人公がいろいろな動きをしている",
      run: () => standing().player,
    },
    when: {
      desc: "絵を選ぶ",
      run: (p) =>
        [
          { ...p, invincible: 90, slash: 10 },
          { ...p, slash: 16, throwPose: 5 },
          { ...p, slash: 10 },
          { ...p, slash: 2 },
          { ...p, throwPose: 5, onGround: false },
          { ...p, onGround: false, vy: -3 },
          { ...p, onGround: false, vy: 2 },
          { ...p, vx: 2 },
          p,
        ].map((q) => transformHeroFrame(q, { frame: 0 })),
    },
    yields: {
      desc: "のけぞり・斬る・投げる・空中・走る・待機の順に優先して選ぶ",
      run: (frames: number[]) => {
        expect(frames).toEqual([12, 8, 9, 10, 11, 6, 7, 2, 0]);
      },
    },
  });

  specIt(spec, "sprite.anchor", {
    given: {
      desc: "足元に合わせる物と、中心に合わせる物がある",
      run: () => ({ x: 100, y: 40, w: 12, h: 24 }),
    },
    when: {
      desc: "32px のコマを置く",
      run: (box) => ({
        feet: transformSprite(box, { col: 1, row: 1, anchor: "feet" }),
        middle: transformSprite(box, { col: 0, row: 0, anchor: "middle" }),
      }),
    },
    yields: [
      {
        desc: "足元に合わせる物は絵の下辺が箱の下辺にそろう",
        run: ({ feet }) => {
          expect(feet).toEqual({
            sx: 32,
            sy: 32,
            sw: 32,
            sh: 32,
            x: 90,
            y: 32,
          });
        },
      },
      {
        desc: "中心に合わせる物は中心どうしがそろう",
        run: ({ middle }) => {
          expect(middle.x + 16).toBe(106);
          expect(middle.y + 16).toBe(52);
        },
      },
    ],
  });

  specIt(spec, "camera", {
    given: {
      desc: "主人公が面の左端・中ほど・右端にいる",
      run: () => [at({ x: 10 }), at({ x: 800 }), at({ x: 1580 })],
    },
    when: {
      desc: "カメラの位置を決める",
      run: (states) =>
        states.map((s) =>
          transformCamera(s, { mapWidth: WIDTH * 16, width: 400, scale: 1 }),
        ),
    },
    yields: [
      {
        desc: "面の端は越えない",
        run: ([left, , right]) => {
          expect(left).toBe(0);
          expect(right).toBe(WIDTH * 16 - 400);
        },
      },
      {
        desc: "中ほどでは主人公を画面の左から 4 割に置く",
        run: ([, middle]) => {
          expect(middle).toBe(800 + 6 - 160);
        },
      },
    ],
  });

  specIt(spec, "slash", {
    given: { desc: "右を向いて刀を振っている", run: () => standing().player },
    when: {
      desc: "刀の軌跡を作る",
      run: (p) =>
        Array.from({ length: 16 }, (_, i) =>
          transformSlash({ ...p, slash: 16 - i }),
        ),
    },
    yields: [
      {
        desc: "当たりのある間だけ主人公の前に弧を描く",
        run: (paths, p) => {
          paths.slice(3, 11).forEach((path) => {
            expect(path).toMatch(/^M [\d.]+ [\d.]+ A /);
            expect(Number(path.split(" ")[1])).toBeGreaterThan(p.x);
          });
        },
      },
      {
        desc: "振り始めと振り終わりは描かない",
        run: (paths) => {
          expect(paths.slice(0, 3)).toEqual(["", "", ""]);
          expect(paths.slice(11)).toEqual(["", "", "", "", ""]);
        },
      },
    ],
  });

  specIt(spec, "fit", {
    given: {
      desc: "横長の画面と縦長の画面",
      run: () => [
        { width: 844, height: 448 },
        { width: 640, height: 900 },
      ],
    },
    when: {
      desc: "描く物を作る",
      run: (sizes) =>
        sizes.map((size) => transformScene(standing(), STAGE, size)),
    },
    yields: [
      {
        desc: "横長では縦 14 マスを画面の高さに合わせる",
        run: ([wide]) => {
          expect(wide?.scale).toBe(2);
          expect(wide?.top).toBe(0);
        },
      },
      {
        desc: "縦長では横 20 マスが収まるまで縮め、上下の真ん中に置く",
        run: ([, tall]) => {
          expect(tall?.scale).toBe(2);
          expect(tall?.width).toBe(320);
          expect(tall?.top).toBe((900 - 448) / 2);
        },
      },
    ],
  });

  specIt(spec, "blink", {
    given: {
      desc: "被弾して無敵になっている",
      run: () => at({ invincible: 60 }),
    },
    when: {
      desc: "描く物を作る",
      run: (s) =>
        Array.from(
          { length: 8 },
          (_, frame) =>
            transformScene({ ...s, frame }, STAGE, { width: 800, height: 448 })
              .hero.length,
        ),
    },
    yields: {
      desc: "4 フレームごとに主人公を消して点滅させる",
      run: (shown: number[]) => {
        expect(shown).toEqual([1, 1, 1, 1, 0, 0, 0, 0]);
      },
    },
  });
});
