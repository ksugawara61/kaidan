import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import type { Action, GameState } from "../../domain/state/types.ts";
import { fixture } from "./fixture.ts";
import { newGame, replay, step } from "./game.ts";
import { spec } from "./spec.ts";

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
        expect(a.map).toEqual(b.map);
        expect(a.enemies).toEqual(b.enemies);
      },
    },
  });

  specIt(spec, "move.floor", {
    given: { desc: "隣が床", run: () => fixture(["#####", "#@..#", "#####"]) },
    when: {
      desc: "床の方向へ移動する",
      run: (s) => step(s, { type: "move", dir: "right" }),
    },
    yields: [
      {
        desc: "1 マス進む",
        run: (next) => expect(next.player.pos).toEqual({ x: 2, y: 1 }),
      },
      { desc: "ターンが 1 進む", run: (next) => expect(next.turn).toBe(1) },
    ],
  });

  specIt(spec, "move.wall", {
    given: { desc: "隣が壁", run: () => fixture(["####", "#@.#", "####"]) },
    when: {
      desc: "壁の方向へ移動する",
      run: (s) => step(s, { type: "move", dir: "up" }),
    },
    yields: {
      desc: "状態が変わらず手番も使わない",
      run: (next, s) => expect(next).toBe(s),
    },
  });

  specIt(spec, "attack.kill", {
    given: {
      desc: "隣に体力の少ない敵がいる",
      run: () => fixture(["#####", "#@r.#", "#####"], { enemyHp: 1 }),
    },
    when: {
      desc: "敵の方向へ移動する",
      run: (s) => step(s, { type: "move", dir: "right" }),
    },
    yields: [
      { desc: "敵を倒す", run: (next) => expect(next.enemies).toHaveLength(0) },
      {
        desc: "倒したことがログに出る",
        run: (next) => expect(next.log).toContain("ネズミを倒した。"),
      },
    ],
  });

  specIt(spec, "enemy.chase", {
    given: {
      desc: "見えている敵が離れた所にいる",
      run: () => fixture(["#######", "#@...r#", "#######"]),
    },
    when: { desc: "その場で待つ", run: (s) => step(s, wait) },
    yields: {
      desc: "敵が 1 歩近づく",
      run: (next: GameState) =>
        expect(next.enemies[0]?.pos).toEqual({ x: 4, y: 1 }),
    },
  });

  specIt(spec, "enemy.unseen", {
    given: {
      desc: "壁の向こうに敵がいる",
      run: () => fixture(["#######", "#@.#.r#", "#######"]),
    },
    when: { desc: "その場で待つ", run: (s) => step(s, wait) },
    yields: {
      desc: "敵は動かない",
      run: (next: GameState) =>
        expect(next.enemies[0]?.pos).toEqual({ x: 5, y: 1 }),
    },
  });

  specIt(spec, "enemy.attack", {
    given: {
      desc: "隣に敵がいる",
      run: () => fixture(["#####", "#@r.#", "#####"]),
    },
    when: { desc: "その場で待つ", run: (s) => step(s, wait) },
    yields: {
      desc: "プレイヤーの体力が減る",
      run: (next: GameState, s: GameState) =>
        expect(next.player.hp).toBeLessThan(s.player.hp),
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
          map: {
            ...s.map,
            tiles: s.map.tiles.map((t, i) =>
              i === 5 ? ("stairs" as const) : t,
            ),
          },
        };
        return step(onStairs, { type: "descend" });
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
          expect(next.map.width).not.toBe(s.map.width);
          expect(
            next.visible[
              next.player.pos.y * next.map.width + next.player.pos.x
            ],
          ).toBe(true);
        },
      },
    ],
  });

  specIt(spec, "descend.not-on-stairs", {
    given: {
      desc: "階段の上にいない",
      run: () => fixture(["####", "#@>#", "####"]),
    },
    when: { desc: "階段を降りる", run: (s) => step(s, { type: "descend" }) },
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
    when: { desc: "その場で待つ", run: (s) => step(s, wait) },
    yields: [
      { desc: "力尽きる", run: (next) => expect(next.status).toBe("dead") },
      {
        desc: "それ以降の行動を受け付けない",
        run: (next) => expect(step(next, wait)).toBe(next),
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
        return { actions, played: actions.reduce(step, newGame(11)) };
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
