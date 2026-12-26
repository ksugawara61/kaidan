import type { GameSummary } from "@kaidan/core";
import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { type EffectsView, transformEffects } from "./scene/effects";
import {
  type FramesView,
  type TilesView,
  transformEnemyFrames,
  transformHeroFrames,
  transformTiles,
} from "./scene/transform";
import { spec } from "./spec";
import { transformDungeon, transformSwipe, transformTint } from "./transform";

/** 地下 4 階・Lv 3 の、画面に出す値 */
const summary = (overrides: Partial<GameSummary> = {}): GameSummary => ({
  depth: 4,
  goalDepth: 10,
  turn: 120,
  hp: 18,
  maxHp: 28,
  level: 3,
  xp: 12,
  nextXp: 30,
  atk: 6,
  def: 2,
  fullness: 40,
  maxFullness: 100,
  gold: 0,
  conditions: [],
  log: ["レベル 3 に上がった！"],
  status: "playing",
  facing: "down",
  onStairs: false,
  underfoot: undefined,
  inventory: [],
  inventoryLimit: 20,
  ...overrides,
});

const swipe = (translationX: number, translationY: number) =>
  transformSwipe({ translationX, translationY });

/** 右隣（3, 2）にいる敵 */
const neighbor = (kind: "rat" | "shopkeeper", hp: number) => ({
  id: 1,
  kind,
  pos: { x: 3, y: 2 },
  hp,
  maxHp: 5,
  atk: 1,
  def: 0,
  energy: 0,
});

describe("dungeon", () => {
  specIt(spec, "hud.level", {
    given: {
      desc: "レベルが上がって経験値がたまっている",
      run: () => summary(),
    },
    when: {
      desc: "HUD に出す数値を取り出す",
      run: (s) => transformDungeon(s).hud,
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
      {
        desc: "今の階と目標の階が並ぶ",
        run: (hud) => expect(hud).toMatchObject({ depth: 4, goalDepth: 10 }),
      },
    ],
  });

  specIt(spec, "log.recent", {
    given: {
      desc: "ログが 5 行たまり、混乱している",
      run: () =>
        summary({ log: ["1", "2", "3", "4", "5"], conditions: ["混乱"] }),
    },
    when: {
      desc: "盤面に重ねるログを取り出す",
      run: (s) => transformDungeon(s).log,
    },
    yields: [
      {
        desc: "直近の 3 行だけが古い順に並ぶ",
        run: (log) => expect(log.log).toEqual(["3", "4", "5"]),
      },
      {
        desc: "状態異常の名前が並ぶ",
        run: (log) => expect(log.conditions).toEqual(["混乱"]),
      },
    ],
  });

  specIt(spec, "swipe.direction", {
    when: {
      desc: "縦・横・斜めにスワイプする",
      run: () => [
        swipe(80, 10),
        swipe(-80, 30),
        swipe(5, 60),
        swipe(-20, -90),
        swipe(60, 50),
        swipe(-50, -60),
      ],
    },
    yields: {
      desc: "いちばん近い 8 方向のどれかに 1 マス進む操作になる",
      run: (dirs) =>
        expect(dirs).toEqual([
          "right",
          "left",
          "down",
          "up",
          "down-right",
          "up-left",
        ]),
    },
  });

  specIt(spec, "swipe.short", {
    when: { desc: "ごく短くスワイプする", run: () => swipe(10, -12) },
    yields: {
      desc: "移動の操作にならない",
      run: (dir) => expect(dir).toBeUndefined(),
    },
  });
  specIt(spec, "tint", {
    when: {
      desc: "状態異常のないキャラクター・眠っているキャラクター・眠って混乱しているキャラクターの色を決める",
      run: () => ({
        none: transformTint({}),
        sleep: transformTint({ conditions: { sleep: 3 } }),
        both: transformTint({ conditions: { confused: 2, sleep: 3 } }),
      }),
    },
    yields: [
      {
        desc: "状態異常がなければ白",
        run: ({ none }) => expect(none).toBe("#ffffff"),
      },
      {
        desc: "眠っていれば青く、いくつもかかっていれば眠りの色を優先する",
        run: ({ sleep, both }) => {
          expect(sleep).toBe("#7f8cff");
          expect(both).toBe(sleep);
        },
      },
    ],
  });

  specIt(spec, "terrain.variation", {
    given: {
      desc: "床が横に 3 マス並んでいる",
      run: () =>
        ({
          map: { width: 3, height: 1, tiles: ["floor", "floor", "floor"] },
          visible: [true, true, true],
          explored: [true, true, true],
        }) satisfies Parameters<typeof transformTiles>[0],
    },
    when: {
      desc: "3D に並べるマスの向きと明るさを 2 回決める",
      run: (game) => [transformTiles(game), transformTiles(game)] as const,
    },
    yields: {
      desc: "同じマスは毎回同じ向き（0〜3）と明るさ（1 ± 0.06）になり、マスによって向きが違う",
      run: ([first, second]: readonly TilesView[]) => {
        expect(first).toEqual(second);
        expect(first?.every((t) => [0, 1, 2, 3].includes(t.turn))).toBe(true);
        expect(first?.every((t) => Math.abs(t.shade - 1) <= 0.06)).toBe(true);
        expect(new Set(first?.map((t) => t.turn)).size).toBeGreaterThan(1);
      },
    },
  });

  specIt(spec, "hero.frames", {
    when: {
      desc: "プレイヤーが下・上・右・左・右上・左下を向いたときの絵を決める",
      run: () =>
        (["down", "up", "right", "left", "up-right", "down-left"] as const).map(
          transformHeroFrames,
        ),
    },
    yields: [
      {
        desc: "下・上・右・左はそれぞれ別の段の絵になり、右上は右、左下は左と同じ段になる",
        run: (frames: FramesView[]) => {
          const rows = frames.map((f) => f.idle[0]?.offsetY);
          expect(new Set(rows.slice(0, 4)).size).toBe(4);
          expect(rows[4]).toBe(rows[2]);
          expect(rows[5]).toBe(rows[3]);
        },
      },
      {
        desc: "待機 2・歩き 4・攻撃 2 コマが、左から順に並ぶ",
        run: ([down]: FramesView[]) => {
          const cols = [
            ...(down?.idle ?? []),
            ...(down?.walk ?? []),
            ...(down?.attack ?? []),
          ].map((uv) => uv.offsetX * 8);
          expect(cols).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
        },
      },
    ],
  });

  specIt(spec, "enemy.frames", {
    given: {
      desc: "敵の左にプレイヤーがいるときと、右にいるとき",
      run: () => ({ kind: "goblin" as const, pos: { x: 5, y: 3 } }),
    },
    when: {
      desc: "敵の絵を決める",
      run: (enemy) =>
        [
          { x: 2, y: 3 },
          { x: 8, y: 3 },
        ].map((pos) => transformEnemyFrames(enemy, { pos })),
    },
    yields: {
      desc: "右向きに描いた絵を、プレイヤーが左にいるときだけ左右反転して貼る",
      run: ([left, right]: FramesView[]) => {
        expect(left?.sheet).toBe("enemies");
        expect(left?.idle[0]?.repeatX).toBeLessThan(0);
        expect(right?.idle[0]?.repeatX).toBeGreaterThan(0);
      },
    },
  });

  specIt(spec, "effects.swing", {
    given: {
      desc: "右を向き、右隣に敵がいない・敵がいる・怒っていない店主がいる",
      run: () => {
        const before = {
          depth: 1,
          turn: 1,
          facing: "right" as const,
          player: {
            id: 0,
            pos: { x: 2, y: 2 },
            hp: 10,
            maxHp: 10,
            atk: 3,
            def: 0,
          },
          map: { width: 5, height: 5, tiles: [] },
          inventory: [],
          knowledge: { appearances: {}, identified: [], notes: {} },
        };
        return [
          [{ ...before, enemies: [] }, []],
          [{ ...before, enemies: [neighbor("rat", 5)] }, [neighbor("rat", 2)]],
          [
            { ...before, enemies: [neighbor("shopkeeper", 5)] },
            [neighbor("shopkeeper", 5)],
          ],
        ] as const;
      },
    },
    when: {
      desc: "攻撃した手の前後の差から演出を組み立てる",
      run: (cases) =>
        cases.map(([before, after]) =>
          transformEffects(
            { ...before, turn: 2, enemies: [...after] },
            before as never,
            { type: "attack" },
          ),
        ),
    },
    yields: [
      {
        desc: "敵がいなければ右隣のマスに空振りの軌跡を出し、プレイヤーが右へ踏み込む",
        run: ([air]: EffectsView[]) => {
          expect(air?.swing).toEqual({ x: 3, y: 2, dx: 1, dy: 0 });
          expect(air?.lunges).toEqual([{ actor: "player", dx: 1, dy: 0 }]);
          expect(air?.hits).toEqual([]);
        },
      },
      {
        desc: "敵に当たれば空振りの軌跡は出さず、ダメージの数字を出す",
        run: ([, hit]: EffectsView[]) => {
          expect(hit?.swing).toBeUndefined();
          expect(hit?.hits.map((h) => h.key)).toEqual(["enemy-1"]);
        },
      },
      {
        desc: "店主に話しかけた手では空振りの軌跡を出さない",
        run: ([, , talk]: EffectsView[]) => expect(talk?.swing).toBeUndefined(),
      },
    ],
  });
});
