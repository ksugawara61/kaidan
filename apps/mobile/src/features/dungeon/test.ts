import type { GameSummary } from "@kaidan/core";
import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { spec } from "./spec";
import { transformDungeon, transformSwipe } from "./transform";

/** 地下 4 階・Lv 3 の、画面に出す値 */
const summary = (overrides: Partial<GameSummary> = {}): GameSummary => ({
  job: "swordsman",
  jobName: "剣士",
  skills: [],
  arrows: [],
  staffs: [],
  seed: 1,
  dungeonName: "岩角の洞",
  depth: 4,
  goalDepth: 5,
  boss: undefined,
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
  equipment: [],
  checkout: undefined,
  ...overrides,
});

const swipe = (translationX: number, translationY: number) =>
  transformSwipe({ translationX, translationY });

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
        run: (hud) => expect(hud).toMatchObject({ depth: 4, goalDepth: 5 }),
      },
      {
        desc: "最下階でなければ、ボスの体力のバーは出さない（最大が 0）",
        run: (hud) => expect(hud).toMatchObject({ bossHp: 0, bossMaxHp: 0 }),
      },
    ],
  });

  specIt(spec, "hud.boss", {
    given: {
      desc: "最下階でボスの体力が減っている",
      run: () =>
        summary({
          depth: 5,
          boss: {
            name: "岩角の獣",
            hp: 30,
            maxHp: 120,
            awake: true,
            enraged: true,
            stunned: false,
            broken: "角折れ",
          },
        }),
    },
    when: {
      desc: "HUD に出す数値を取り出す",
      run: (s) => transformDungeon(s).hud,
    },
    yields: {
      desc: "ボスの体力と最大の体力、怒っているか、壊した部位が並ぶ",
      run: (hud) =>
        expect(hud).toMatchObject({
          bossHp: 30,
          bossMaxHp: 120,
          bossEnraged: true,
          bossBroken: "角折れ",
        }),
    },
  });

  specIt(spec, "hud.wear", {
    given: {
      desc: "剣が下がりきり、鉄の盾は半分より少し傷んでいる",
      run: () =>
        summary({
          equipment: [
            {
              slot: "weapon",
              name: "剣",
              power: 1,
              basePower: 2,
              left: 0,
              total: 15,
            },
            {
              slot: "shield",
              name: "鉄の盾",
              power: 2,
              basePower: 2,
              left: 6,
              total: 15,
            },
          ],
        }),
    },
    when: {
      desc: "HUD に出す数値を取り出す",
      run: (s) => transformDungeon(s).hud,
    },
    yields: [
      {
        desc: "攻の印は空で赤く、下がりきったことが分かる",
        run: (hud) =>
          expect(hud).toMatchObject({
            atkWear: 0,
            atkTone: "danger",
            atkSpent: true,
          }),
      },
      {
        desc: "防の印は残りの割合で、黄色になる",
        run: (hud) =>
          expect(hud).toMatchObject({
            defWear: 0.4,
            defTone: "warn",
            defSpent: false,
          }),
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
});
