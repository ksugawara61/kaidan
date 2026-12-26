import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import type { Enemy, Projectile } from "../../domain/state/types.ts";
import { TUNING } from "../../domain/tuning/tuning.ts";
import { stageOf } from "../../rules/game/fixture.ts";
import { newGame } from "../../rules/game/new-game.ts";
import { strike, touch } from "./combat.ts";
import { spec } from "./spec.ts";

const STAGE = stageOf(["...........", ".......PT.G", "###########"]);

const setup = () => {
  const state = newGame(STAGE);
  const enemy = state.enemies[0];
  if (!enemy) throw new Error("敵がいない");
  return { player: state.player, enemy };
};

const over = (enemy: Enemy) => ({
  x: enemy.x - 4,
  y: enemy.y,
  w: 8,
  h: 8,
});

const shuriken = (enemy: Enemy): Projectile => ({
  ...over(enemy),
  id: 99,
  vx: 4,
  life: 10,
});

describe("combat", () => {
  specIt(spec, "slash", {
    given: {
      desc: "刀の当たりが化け狸に重なっている",
      run: () => setup().enemy,
    },
    when: {
      desc: "当たりを調べる",
      run: (enemy) => {
        const slash = over(enemy);
        const once = strike([enemy], { slash, projectiles: [] });
        const twice = strike(once.enemies, { slash, projectiles: [] });
        return { once, twice };
      },
    },
    yields: [
      {
        desc: "化け狸の体力が 1 減ってのけぞる",
        run: ({ once }) => {
          expect(once.enemies[0]?.hp).toBe(TUNING.enemyHp - 1);
          expect(once.enemies[0]?.hurt).toBe(TUNING.enemyHurt);
        },
      },
      {
        desc: "のけぞっている間は同じ刀が当たらない",
        run: ({ twice }) => {
          expect(twice.enemies[0]?.hp).toBe(TUNING.enemyHp - 1);
        },
      },
    ],
  });

  specIt(spec, "shuriken.hit", {
    given: {
      desc: "手裏剣が化け狸に重なっている",
      run: () => setup().enemy,
    },
    when: {
      desc: "当たりを調べる",
      run: (enemy) =>
        strike([enemy], { slash: undefined, projectiles: [shuriken(enemy)] }),
    },
    yields: [
      {
        desc: "化け狸の体力が 1 減る",
        run: ({ enemies }) => {
          expect(enemies[0]?.hp).toBe(TUNING.enemyHp - 1);
        },
      },
      {
        desc: "当たった手裏剣は消える",
        run: ({ projectiles }) => {
          expect(projectiles).toEqual([]);
        },
      },
    ],
  });

  specIt(spec, "defeat", {
    given: {
      desc: "体力 1 の化け狸に刀が当たる",
      run: () => ({ ...setup().enemy, hp: 1 }),
    },
    when: {
      desc: "当たりを調べる",
      run: (enemy) => strike([enemy], { slash: over(enemy), projectiles: [] }),
    },
    yields: {
      desc: "倒した数が 1 になり、倒れて消えるまでの残りが付く",
      run: ({ defeated, enemies }: { defeated: number; enemies: Enemy[] }) => {
        expect(defeated).toBe(1);
        expect(enemies[0]?.defeated).toBe(TUNING.enemyDefeated);
      },
    },
  });

  specIt(spec, "touch", {
    given: { desc: "主人公が化け狸に触れている", run: setup },
    when: {
      desc: "触れたかを調べる",
      run: ({ player, enemy }) => {
        const hit = touch({ ...player, x: enemy.x - 4 }, [enemy]);
        return { hit, again: touch(hit, [enemy]) };
      },
    },
    yields: [
      {
        desc: "体力が 1 減り、敵と反対へはじかれる",
        run: ({ hit }) => {
          expect(hit.hp).toBe(TUNING.playerHp - 1);
          expect(hit.vx).toBeLessThan(0);
          expect(hit.vy).toBeLessThan(0);
        },
      },
      {
        desc: "無敵の間は続けて減らない",
        run: ({ again }) => {
          expect(again.hp).toBe(TUNING.playerHp - 1);
        },
      },
    ],
  });
});
