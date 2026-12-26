import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import type { Enemy, Stage } from "../../domain/state/types.ts";
import { stageOf } from "../../rules/game/fixture.ts";
import { newGame } from "../../rules/game/new-game.ts";
import { stepEnemy } from "./enemy.ts";
import { spec } from "./spec.ts";

const LEDGE = stageOf([
  "P.........G",
  "...........",
  "....T......",
  "...####....",
  "...........",
  "###########",
]);

const WALL = stageOf(["P....G.", "#..T..#", "#######"]);

const first = (stage: Stage): Enemy => {
  const enemy = newGame(stage).enemies[0];
  if (!enemy) throw new Error("敵がいない");
  return enemy;
};

const run = (stage: Stage, start: Enemy, frames: number) =>
  Array.from({ length: frames }).reduce<Enemy[]>(
    (trail) => [...trail, stepEnemy(stage.map, trail.at(-1) ?? start)],
    [],
  );

describe("enemy", () => {
  specIt(spec, "ledge", {
    given: {
      desc: "化け狸が足場の上を歩いている",
      run: () => first(LEDGE),
    },
    when: {
      desc: "しばらく進める",
      run: (start) => run(LEDGE, start, 400),
    },
    yields: [
      {
        desc: "足場から落ちない",
        run: (trail) => {
          trail.slice(30).forEach((e) => {
            expect(e.y + e.h).toBe(48);
            expect(e.x).toBeGreaterThanOrEqual(48);
            expect(e.x + e.w).toBeLessThanOrEqual(112);
          });
        },
      },
      {
        desc: "崖の手前で向きを変える",
        run: (trail) => {
          const facings = new Set(trail.map((e) => e.facing));
          expect(facings).toEqual(new Set([1, -1]));
        },
      },
    ],
  });

  specIt(spec, "wall", {
    given: {
      desc: "化け狸が壁に向かって歩いている",
      run: () => first(WALL),
    },
    when: { desc: "しばらく進める", run: (start) => run(WALL, start, 200) },
    yields: {
      desc: "壁で向きを変える",
      run: (trail: Enemy[]) => {
        const turned = trail.findIndex((e) => e.facing === 1);
        expect(turned).toBeGreaterThan(0);
        expect(trail[turned]?.x).toBe(16);
      },
    },
  });

  specIt(spec, "defeated", {
    given: {
      desc: "倒れた化け狸",
      run: () => ({ ...first(WALL), hp: 0, defeated: 10 }),
    },
    when: {
      desc: "1 フレーム進める",
      run: (start) => stepEnemy(WALL.map, start),
    },
    yields: {
      desc: "歩かず、消えるまでの残りだけが減る",
      run: (next, start) => {
        expect(next).toEqual({ ...start, defeated: 9 });
      },
    },
  });
});
