import type { GameSummary } from "@kaidan/core";
import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import {
  type FramesView,
  type TilesView,
  transformHeroFrames,
  transformTiles,
  transformTint,
} from "./scene/transform";
import { spec } from "./spec";
import { transformDungeon, transformSwipe } from "./transform";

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
  underfoot: false,
  inventory: [],
  inventoryLimit: 20,
  ...overrides,
});

const swipe = (translationX: number, translationY: number) =>
  transformSwipe({ translationX, translationY });

/** 持ち物の 1 行の既定値 */
const row = { equipped: false, nameable: false, note: "" } as const;

describe("dungeon", () => {
  specIt(spec, "hud.level", {
    given: {
      desc: "レベルが上がって経験値がたまっている",
      run: () => summary(),
    },
    when: {
      desc: "HUD に出す数値を取り出す",
      run: (s) =>
        transformDungeon(s, { selected: undefined, labeling: false }).hud,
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
      run: (s) =>
        transformDungeon(s, { selected: undefined, labeling: false }).log,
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

  specIt(spec, "inventory.selected", {
    given: {
      desc: "剣を装備し、パンを持っている",
      run: () =>
        summary({
          inventory: [
            { ...row, id: 7, name: "剣", verb: "外す", equipped: true },
            { ...row, id: 9, name: "パン", verb: "食べる" },
          ],
        }),
    },
    when: {
      desc: "パンを選んで持ち物の画面に出す形にする",
      run: (s) =>
        transformDungeon(s, { selected: 1, labeling: false }).inventory,
    },
    yields: [
      {
        desc: "見出しに数と上限が出る",
        run: (inv) => expect(inv.title).toBe("持ち物 2 / 20"),
      },
      {
        desc: "名前と装備中かが並ぶ",
        run: (inv) => {
          expect(inv.names).toEqual(["剣", "パン"]);
          expect(inv.equipped).toEqual([true, false]);
        },
      },
      {
        desc: "選んだパンの動詞が出る",
        run: (inv) =>
          expect(inv).toMatchObject({ selected: 1, verb: "食べる" }),
      },
    ],
  });

  specIt(spec, "inventory.label", {
    given: {
      desc: "まだ分からない薬と、パンを持っている",
      run: () =>
        summary({
          inventory: [
            {
              ...row,
              id: 3,
              name: "赤い小瓶（回復？）",
              verb: "飲む",
              nameable: true,
              note: "回復？",
            },
            { ...row, id: 4, name: "パン", verb: "食べる" },
          ],
        }),
    },
    when: {
      desc: "名前を入力しているところで、それぞれを選ぶ",
      run: (s) =>
        [0, 1].map(
          (selected) =>
            transformDungeon(s, { selected, labeling: true }).inventory,
        ),
    },
    yields: [
      {
        desc: "薬は名前を付けられ、入力欄に今の名前が出る",
        run: ([potion]) =>
          expect(potion).toMatchObject({
            nameable: true,
            labeling: true,
            note: "回復？",
          }),
      },
      {
        desc: "パンは名前を付けられず、入力欄も出ない",
        run: ([, bread]) =>
          expect(bread).toMatchObject({ nameable: false, labeling: false }),
      },
    ],
  });

  specIt(spec, "inventory.gone", {
    given: {
      desc: "選んでいた持ち物を使い切った",
      run: () => summary({ inventory: [] }),
    },
    when: {
      desc: "持ち物の画面に出す形にする",
      run: (s) =>
        transformDungeon(s, { selected: 0, labeling: false }).inventory,
    },
    yields: {
      desc: "何も選んでいないことになる",
      run: (inv) =>
        expect(inv).toMatchObject({ selected: undefined, verb: undefined }),
    },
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
});
