import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { createRng } from "../../domain/rng/index.ts";
import type { GameState } from "../../domain/state/types.ts";
import { fixture, advance } from "../../rules/turn/fixture.ts";
import { planHouse } from "./index.ts";
import { spec } from "./spec.ts";

const ROOMS = [0, 1, 2, 3].map((i) => ({ x: i * 10, y: 1, w: 5, h: 5 }));

describe("room", () => {
  specIt(spec, "plan", {
    given: { desc: "部屋が 4 つある", run: () => ROOMS },
    when: {
      desc: "地下 1 階と地下 5 階でモンスターハウスを何度か決める",
      run: (rooms) => {
        const rng = createRng(3);
        const at = (depth: number) =>
          Array.from({ length: 40 }, () => planHouse(rng, rooms, depth));
        return { shallow: at(1), deep: at(5) };
      },
    },
    yields: [
      {
        desc: "浅い階には作らない",
        run: ({ shallow }) =>
          expect(shallow.every((h) => h === undefined)).toBe(true),
      },
      {
        desc: "深い階ではときどき作り、開始の部屋は選ばない",
        run: ({ deep }) => {
          const made = deep.filter((h) => h !== undefined);
          expect(made.length).toBeGreaterThan(0);
          expect(made.length).toBeLessThan(deep.length);
          expect(made).not.toContain(0);
        },
      },
    ],
  });

  specIt(spec, "enter", {
    given: {
      desc: "モンスターハウスの入り口の手前にいて、中に眠った敵がいる",
      run: (): GameState => {
        const s = fixture(["#######", "#@.r..#", "#######"]);
        return {
          ...s,
          floor: {
            ...s.floor,
            rooms: [
              { x: 1, y: 1, w: 1, h: 1 },
              { x: 2, y: 1, w: 4, h: 1 },
            ],
            monsterHouse: 1,
            enemies: s.floor.enemies.map((e) => ({
              ...e,
              conditions: { sleep: 9999 },
            })),
          },
        };
      },
    },
    when: {
      desc: "部屋に入る",
      run: (s) => {
        const entered = advance(s, { type: "move", dir: "right" });
        return { entered, again: advance(entered, { type: "wait" }) };
      },
    },
    yields: [
      {
        desc: "中の敵が目を覚ます",
        run: ({ entered }) =>
          expect(entered.floor.enemies[0]?.conditions?.sleep).toBeUndefined(),
      },
      {
        desc: "モンスターハウスだと記録に出て、二度は起きない",
        run: ({ entered, again }) => {
          expect(entered.log).toContain("モンスターハウスだ！");
          expect(entered.floor.monsterHouse).toBeUndefined();
          expect(
            again.log.filter((l) => l === "モンスターハウスだ！"),
          ).toHaveLength(1);
        },
      },
    ],
  });
});
