import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { spec } from "./spec";
import { transformHud, transformSwipe } from "./transform";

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
        fullness: 40,
        maxFullness: 100,
      }),
    },
    when: {
      desc: "HUD に出す数値を取り出す",
      run: (game) => transformHud(game, { nextXp: 30, goalDepth: 10 }),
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
