import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import type { Action, GameState } from "../../domain/state/types.ts";
import { fixture } from "../../rules/turn/fixture.ts";
import { step } from "../../rules/turn/game.ts";
import { spec } from "./spec.ts";

const wait: Action = { type: "wait" };

describe("move", () => {
  specIt(spec, "diagonal.floor", {
    given: {
      desc: "斜めの先が床で、縦と横の隣も床",
      run: () => fixture(["#####", "#@..#", "#...#", "#####"]),
    },
    when: {
      desc: "斜めに移動する",
      run: (s) => step(s, { type: "move", dir: "down-right" }),
    },
    yields: [
      {
        desc: "斜めに 1 マス進む",
        run: (next) => {
          expect(next.player.pos).toEqual({ x: 2, y: 2 });
          expect(next.turn).toBe(1);
        },
      },
      {
        desc: "その方向を向く",
        run: (next) => expect(next.facing).toBe("down-right"),
      },
    ],
  });

  specIt(spec, "diagonal.corner", {
    given: {
      desc: "斜めの先は床だが、縦か横の隣が壁",
      run: () => fixture(["#####", "#@#.#", "#...#", "#####"]),
    },
    when: {
      desc: "斜めに移動する",
      run: (s) => step(s, { type: "move", dir: "down-right" }),
    },
    yields: [
      {
        desc: "角をまたげず進まない",
        run: (next) => expect(next.player.pos).toEqual({ x: 1, y: 1 }),
      },
      {
        desc: "向きだけ変わり、ターンが進まない",
        run: (next) => {
          expect(next.facing).toBe("down-right");
          expect(next.turn).toBe(0);
        },
      },
    ],
  });

  specIt(spec, "diagonal.attack", {
    given: {
      desc: "斜め隣に体力の少ない敵がいる",
      run: () => fixture(["#####", "#@..#", "#.r.#", "#####"], { enemyHp: 1 }),
    },
    when: {
      desc: "敵の方向へ移動する",
      run: (s) => step(s, { type: "move", dir: "down-right" }),
    },
    yields: {
      desc: "敵を倒す",
      run: (next: GameState) => expect(next.enemies).toHaveLength(0),
    },
  });

  specIt(spec, "diagonal.attack-corner", {
    given: {
      desc: "斜め隣に敵がいるが、間の角が壁",
      run: () => fixture(["#####", "#@#.#", "#.r.#", "#####"], { enemyHp: 1 }),
    },
    when: {
      desc: "敵の方向へ移動する",
      run: (s) => step(s, { type: "move", dir: "down-right" }),
    },
    yields: {
      desc: "攻撃できず、ターンが進まない",
      run: (next: GameState) => {
        expect(next.enemies).toHaveLength(1);
        expect(next.turn).toBe(0);
      },
    },
  });

  specIt(spec, "face", {
    given: {
      desc: "見えている敵が離れた所にいる",
      run: () => fixture(["#######", "#@...r#", "#######"]),
    },
    when: {
      desc: "向きだけ変える",
      run: (s) => step(s, { type: "face", dir: "up-left" }),
    },
    yields: [
      {
        desc: "その方向を向く",
        run: (next) => expect(next.facing).toBe("up-left"),
      },
      {
        desc: "ターンが進まず、敵も動かない",
        run: (next: GameState, s: GameState) => {
          expect(next.turn).toBe(0);
          expect(next.enemies).toEqual(s.enemies);
        },
      },
    ],
  });

  specIt(spec, "enemy.diagonal-attack", {
    given: {
      desc: "斜め隣に敵がいる",
      run: () => fixture(["#####", "#@..#", "#.r.#", "#####"]),
    },
    when: { desc: "その場で待つ", run: (s) => step(s, wait) },
    yields: {
      desc: "敵が斜めから攻撃してくる",
      run: (next: GameState, s: GameState) =>
        expect(next.player.hp).toBeLessThan(s.player.hp),
    },
  });

  specIt(spec, "enemy.corner", {
    given: {
      desc: "斜め隣に敵がいるが、間の角が壁",
      run: () => fixture(["#####", "#@#.#", "#.r.#", "#####"]),
    },
    when: { desc: "その場で待つ", run: (s) => step(s, wait) },
    yields: [
      {
        desc: "敵は攻撃してこない",
        run: (next: GameState, s: GameState) =>
          expect(next.player.hp).toBe(s.player.hp),
      },
      {
        desc: "敵は角を回り込んで縦か横の隣に来る",
        run: (next: GameState) =>
          expect(next.enemies[0]?.pos).toEqual({ x: 1, y: 2 }),
      },
    ],
  });

  specIt(spec, "enemy.diagonal-chase", {
    given: {
      desc: "見えている敵が斜めに離れた所にいる",
      run: () =>
        fixture([
          "#######",
          "#@....#",
          "#.....#",
          "#.....#",
          "#...r.#",
          "#######",
        ]),
    },
    when: { desc: "その場で待つ", run: (s) => step(s, wait) },
    yields: {
      desc: "敵が斜めに 1 歩近づく",
      run: (next: GameState) =>
        expect(next.enemies[0]?.pos).toEqual({ x: 3, y: 3 }),
    },
  });

  specIt(spec, "enemy.fast", {
    given: {
      desc: "速い敵が 3 マス先にいる",
      run: () => fixture(["########", "#@...b.#", "########"]),
    },
    when: { desc: "その場で待つ", run: (s) => step(s, wait) },
    yields: [
      {
        desc: "敵が 1 ターンで 2 歩近づく",
        run: (next: GameState) =>
          expect(next.enemies[0]?.pos).toEqual({ x: 3, y: 1 }),
      },
      {
        desc: "力は持ち越さない",
        run: (next: GameState) => expect(next.enemies[0]?.energy).toBe(0),
      },
    ],
  });
});
