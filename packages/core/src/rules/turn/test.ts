import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import type { Action } from "../../domain/state/action.ts";
import type { GameState } from "../../domain/state/types.ts";
import { fixture, advance } from "./fixture.ts";
import { replay } from "./index.ts";
import { spec } from "./spec.ts";
import { newGame } from "./start.ts";

const wait: Action = { type: "wait" };

describe("turn", () => {
  specIt(spec, "new-game.same-seed", {
    when: {
      desc: "同じシードでゲームを 2 回始める",
      run: () => [newGame(5), newGame(5)] as const,
    },
    yields: {
      desc: "同じダンジョンと同じ敵の配置になる",
      run: ([a, b]) => {
        expect(a.floor.map).toEqual(b.floor.map);
        expect(a.floor.enemies).toEqual(b.floor.enemies);
      },
    },
  });

  specIt(spec, "move.floor", {
    given: { desc: "隣が床", run: () => fixture(["#####", "#@..#", "#####"]) },
    when: {
      desc: "床の方向へ移動する",
      run: (s) => advance(s, { type: "move", dir: "right" }),
    },
    yields: [
      {
        desc: "1 マス進む",
        run: (next) => expect(next.hero.player.pos).toEqual({ x: 2, y: 1 }),
      },
      { desc: "ターンが 1 進む", run: (next) => expect(next.turn).toBe(1) },
    ],
  });

  specIt(spec, "move.wall", {
    given: { desc: "隣が壁", run: () => fixture(["####", "#@.#", "####"]) },
    when: {
      desc: "壁の方向へ移動する",
      run: (s) => advance(s, { type: "move", dir: "up" }),
    },
    yields: [
      {
        desc: "向きだけ変わる",
        run: (next) => expect(next.hero.facing).toBe("up"),
      },
      { desc: "ターンが進まない", run: (next) => expect(next.turn).toBe(0) },
    ],
  });

  specIt(spec, "attack.kill", {
    given: {
      desc: "隣に体力の少ない敵がいる",
      run: () => fixture(["#####", "#@r.#", "#####"], { enemyHp: 1 }),
    },
    when: {
      desc: "敵の方向を攻撃する",
      run: (s) => advance(s, { type: "attack", dir: "right" }),
    },
    yields: [
      {
        desc: "敵を倒す",
        run: (next) => expect(next.floor.enemies).toHaveLength(0),
      },
      {
        desc: "倒したことがログに出る",
        run: (next) => expect(next.log).toContain("ネズミを倒した。経験値 2。"),
      },
    ],
  });

  specIt(spec, "attack.xp", {
    given: {
      desc: "深い階で、隣に体力の少ない敵がいる",
      run: () => ({
        ...fixture(["#####", "#@r.#", "#####"], { enemyHp: 1 }),
        depth: 6,
      }),
    },
    when: {
      desc: "敵を倒す",
      run: (s) => advance(s, { type: "attack", dir: "right" }),
    },
    yields: [
      {
        desc: "その階に応じた経験値が入る",
        // ネズミは 1 階で 2、1 階降りるごとに 12% 増える: 2 + ⌊2 × 60%⌋ = 3
        run: (next) => expect(next.hero.xp).toBe(3),
      },
      {
        desc: "得た経験値がログに出る",
        run: (next) => expect(next.log).toContain("ネズミを倒した。経験値 3。"),
      },
    ],
  });

  specIt(spec, "attack.level-up", {
    given: {
      desc: "次のレベルまであと少しで、隣に体力の少ない敵がいる",
      run: () => fixture(["#####", "#@r.#", "#####"], { enemyHp: 1, xp: 9 }),
    },
    when: {
      desc: "敵を倒す",
      run: (s) => advance(s, { type: "attack", dir: "right" }),
    },
    yields: [
      {
        desc: "レベルが上がって強くなる",
        run: (next: GameState, s: GameState) => {
          expect(next.hero).toMatchObject({ level: 2, xp: 1 });
          expect(next.hero.player.maxHp).toBeGreaterThan(s.hero.player.maxHp);
          expect(next.hero.player.atk).toBeGreaterThan(s.hero.player.atk);
        },
      },
      {
        desc: "レベルが上がったことがログに出る",
        run: (next: GameState) =>
          expect(next.log).toContain("レベル 2 に上がった！"),
      },
    ],
  });

  specIt(spec, "enemy.chase", {
    given: {
      desc: "見えている敵が離れた所にいる",
      run: () => fixture(["#######", "#@...r#", "#######"]),
    },
    when: { desc: "その場で待つ", run: (s) => advance(s, wait) },
    yields: {
      desc: "敵が 1 歩近づく",
      run: (next: GameState) =>
        expect(next.floor.enemies[0]?.pos).toEqual({ x: 4, y: 1 }),
    },
  });

  specIt(spec, "enemy.unseen", {
    given: {
      desc: "壁の向こうに敵がいる",
      run: () => fixture(["#######", "#@.#.r#", "#######"]),
    },
    when: { desc: "その場で待つ", run: (s) => advance(s, wait) },
    yields: {
      desc: "敵は動かない",
      run: (next: GameState) =>
        expect(next.floor.enemies[0]?.pos).toEqual({ x: 5, y: 1 }),
    },
  });

  specIt(spec, "enemy.attack", {
    given: {
      desc: "隣に敵がいる",
      run: () => fixture(["#####", "#@r.#", "#####"]),
    },
    when: { desc: "その場で待つ", run: (s) => advance(s, wait) },
    yields: {
      desc: "プレイヤーの体力が減る",
      run: (next: GameState, s: GameState) =>
        expect(next.hero.player.hp).toBeLessThan(s.hero.player.hp),
    },
  });

  specIt(spec, "descend.stairs", {
    given: {
      desc: "階段の上にいる",
      run: () => fixture(["####", "#@.#", "####"]),
    },
    when: {
      desc: "階段を降りる",
      run: (s) => {
        const onStairs = {
          ...s,
          floor: {
            ...s.floor,
            map: {
              ...s.floor.map,
              tiles: s.floor.map.tiles.map((t, i) =>
                i === 5 ? ("stairs" as const) : t,
              ),
            },
          },
        };
        return advance(
          { ...onStairs, hero: { ...onStairs.hero, level: 3, xp: 7 } },
          { type: "descend" },
        );
      },
    },
    yields: [
      {
        desc: "地下の深さが 1 増える",
        run: (next) => expect(next.depth).toBe(2),
      },
      {
        desc: "新しいマップの開始地点に立つ",
        run: (next, s) => {
          expect(next.floor.map.width).not.toBe(s.floor.map.width);
          expect(
            next.floor.visible[
              next.hero.player.pos.y * next.floor.map.width +
                next.hero.player.pos.x
            ],
          ).toBe(true);
        },
      },
      {
        desc: "レベルと経験値はそのまま",
        run: (next) => expect(next.hero).toMatchObject({ level: 3, xp: 7 }),
      },
    ],
  });

  specIt(spec, "descend.goal", {
    given: {
      desc: "岩角の洞の地下 4 階で階段の上にいる",
      run: (): GameState => ({
        ...fixture(["####", "#@>#", "####"]),
        dungeon: "shallow",
        depth: 4,
      }),
    },
    when: {
      desc: "階段を降りる",
      run: (s: GameState) =>
        advance(advance(s, { type: "move", dir: "right" }), {
          type: "descend",
        }),
    },
    yields: [
      {
        desc: "地下 5 階の大部屋に着き、階段はない",
        run: (next) => {
          expect(next.depth).toBe(5);
          expect(next.floor.rooms).toHaveLength(1);
          expect(next.floor.map.tiles).not.toContain("stairs");
        },
      },
      {
        desc: "岩角の獣が 1 体だけいて眠っている",
        run: (next) => {
          expect(next.floor.enemies.map((e) => e.kind)).toEqual([
            "horned-beast",
          ]);
          expect(next.floor.enemies[0]?.conditions?.sleep).toBeGreaterThan(0);
        },
      },
      {
        desc: "奥でボスが眠っていることがログに出る",
        run: (next) => expect(next.log).toContain("奥で岩角の獣が眠っている……"),
      },
    ],
  });

  specIt(spec, "descend.not-on-stairs", {
    given: {
      desc: "階段の上にいない",
      run: () => fixture(["####", "#@>#", "####"]),
    },
    when: { desc: "階段を降りる", run: (s) => advance(s, { type: "descend" }) },
    yields: {
      desc: "状態が変わらない",
      run: (next, s) => expect(next).toBe(s),
    },
  });

  specIt(spec, "death", {
    given: {
      desc: "体力が 1 で隣に敵がいる",
      run: () => fixture(["#####", "#@o.#", "#####"], { playerHp: 1 }),
    },
    when: { desc: "その場で待つ", run: (s) => advance(s, wait) },
    yields: [
      { desc: "力尽きる", run: (next) => expect(next.status).toBe("dead") },
      {
        desc: "それ以降の行動を受け付けない",
        run: (next) => expect(advance(next, wait)).toBe(next),
      },
    ],
  });

  specIt(spec, "replay", {
    given: {
      desc: "あるシードで遊んだ行動の列がある",
      run: () => {
        const dirs = ["up", "right", "down", "left"] as const;
        const actions: Action[] = Array.from({ length: 200 }, (_, i) => ({
          type: "move",
          dir: dirs[(i * 7) % 4] ?? "up",
        }));
        return { actions, played: actions.reduce(advance, newGame(11)) };
      },
    },
    when: {
      desc: "同じシードと行動の列で再生する",
      run: ({ actions }) => replay(11, actions),
    },
    yields: {
      desc: "同じ状態になる",
      run: (replayed, { played }) => expect(replayed).toEqual(played),
    },
  });
});
