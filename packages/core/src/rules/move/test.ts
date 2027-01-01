import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import type { Action } from "../../domain/state/action.ts";
import type { GameState } from "../../domain/state/types.ts";
import { fixture, advance } from "../../rules/turn/fixture.ts";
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
      run: (s) => advance(s, { type: "move", dir: "down-right" }),
    },
    yields: [
      {
        desc: "斜めに 1 マス進む",
        run: (next) => {
          expect(next.hero.player.pos).toEqual({ x: 2, y: 2 });
          expect(next.turn).toBe(1);
        },
      },
      {
        desc: "その方向を向く",
        run: (next) => expect(next.hero.facing).toBe("down-right"),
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
      run: (s) => advance(s, { type: "move", dir: "down-right" }),
    },
    yields: [
      {
        desc: "角をまたげず進まない",
        run: (next) => expect(next.hero.player.pos).toEqual({ x: 1, y: 1 }),
      },
      {
        desc: "向きだけ変わり、ターンが進まない",
        run: (next) => {
          expect(next.hero.facing).toBe("down-right");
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
      desc: "敵の方向を攻撃する",
      run: (s) => advance(s, { type: "attack", dir: "down-right" }),
    },
    yields: {
      desc: "敵を倒す",
      run: (next: GameState) => expect(next.floor.enemies).toHaveLength(0),
    },
  });

  specIt(spec, "diagonal.attack-corner", {
    given: {
      desc: "斜め隣に敵がいるが、間の角が壁",
      run: () => fixture(["#####", "#@#.#", "#.r.#", "#####"], { enemyHp: 1 }),
    },
    when: {
      desc: "敵の方向を攻撃する",
      run: (s) => advance(s, { type: "attack", dir: "down-right" }),
    },
    yields: [
      {
        desc: "攻撃は届かず、敵は倒れない",
        run: (next: GameState) => expect(next.floor.enemies).toHaveLength(1),
      },
      {
        desc: "空振りでもターンは進む",
        run: (next: GameState) => expect(next.turn).toBe(1),
      },
    ],
  });

  specIt(spec, "move.enemy", {
    given: {
      desc: "隣に体力の少ない敵がいる",
      run: () => fixture(["#####", "#@r.#", "#...#", "#####"], { enemyHp: 1 }),
    },
    when: {
      desc: "敵の方向へ移動する",
      run: (s) => advance(s, { type: "move", dir: "right" }),
    },
    yields: [
      {
        desc: "殴らずに向きだけ変わる",
        run: (next: GameState) => {
          expect(next.floor.enemies).toHaveLength(1);
          expect(next.hero.player.pos).toEqual({ x: 1, y: 1 });
          expect(next.hero.facing).toBe("right");
        },
      },
      {
        desc: "ターンが進まず、敵も動かない",
        run: (next: GameState, s: GameState) => {
          expect(next.turn).toBe(0);
          expect(next.floor.enemies).toEqual(s.floor.enemies);
        },
      },
    ],
  });

  specIt(spec, "face", {
    given: {
      desc: "見えている敵が離れた所にいる",
      run: () => fixture(["#######", "#@...r#", "#######"]),
    },
    when: {
      desc: "向きだけ変える",
      run: (s) => advance(s, { type: "face", dir: "up-left" }),
    },
    yields: [
      {
        desc: "その方向を向く",
        run: (next) => expect(next.hero.facing).toBe("up-left"),
      },
      {
        desc: "ターンが進まず、敵も動かない",
        run: (next: GameState, s: GameState) => {
          expect(next.turn).toBe(0);
          expect(next.floor.enemies).toEqual(s.floor.enemies);
        },
      },
    ],
  });

  specIt(spec, "attack.facing", {
    given: {
      desc: "向いている方向の斜め隣に体力の少ない敵がいる",
      run: () =>
        advance(fixture(["#####", "#@..#", "#.r.#", "#####"], { enemyHp: 1 }), {
          type: "face",
          dir: "down-right",
        }),
    },
    when: {
      desc: "その場で攻撃する",
      run: (s) => advance(s, { type: "attack" }),
    },
    yields: [
      {
        desc: "敵を倒す",
        run: (next: GameState) => expect(next.floor.enemies).toHaveLength(0),
      },
      {
        desc: "その場から動かない",
        run: (next: GameState) =>
          expect(next.hero.player.pos).toEqual({ x: 1, y: 1 }),
      },
    ],
  });

  specIt(spec, "attack.air", {
    given: {
      desc: "向いている方向の隣が空の床",
      run: () => fixture(["#####", "#@..#", "#...#", "#####"]),
    },
    when: {
      desc: "その場で攻撃する",
      run: (s) => advance(s, { type: "attack" }),
    },
    yields: [
      {
        desc: "空を切り、その場から動かない",
        run: (next: GameState) => {
          expect(next.hero.player.pos).toEqual({ x: 1, y: 1 });
          expect(next.log.at(-1)).toBe("空を切った。");
        },
      },
      {
        desc: "ターンが進む",
        run: (next: GameState) => expect(next.turn).toBe(1),
      },
    ],
  });

  specIt(spec, "attack.dir", {
    given: {
      desc: "下を向いていて、右隣に体力の少ない敵がいる",
      run: () => fixture(["#####", "#@r.#", "#...#", "#####"], { enemyHp: 1 }),
    },
    when: {
      desc: "右を指定して攻撃する",
      run: (s) => advance(s, { type: "attack", dir: "right" }),
    },
    yields: [
      {
        desc: "右を向く",
        run: (next: GameState) => expect(next.hero.facing).toBe("right"),
      },
      {
        desc: "敵を倒す",
        run: (next: GameState) => expect(next.floor.enemies).toHaveLength(0),
      },
    ],
  });

  specIt(spec, "enemy.diagonal-attack", {
    given: {
      desc: "斜め隣に敵がいる",
      run: () => fixture(["#####", "#@..#", "#.r.#", "#####"]),
    },
    when: { desc: "その場で待つ", run: (s) => advance(s, wait) },
    yields: {
      desc: "敵が斜めから攻撃してくる",
      run: (next: GameState, s: GameState) =>
        expect(next.hero.player.hp).toBeLessThan(s.hero.player.hp),
    },
  });

  specIt(spec, "enemy.corner", {
    given: {
      desc: "斜め隣に敵がいるが、間の角が壁",
      run: () => fixture(["#####", "#@#.#", "#.r.#", "#####"]),
    },
    when: { desc: "その場で待つ", run: (s) => advance(s, wait) },
    yields: [
      {
        desc: "敵は攻撃してこない",
        run: (next: GameState, s: GameState) =>
          expect(next.hero.player.hp).toBe(s.hero.player.hp),
      },
      {
        desc: "敵は角を回り込んで縦か横の隣に来る",
        run: (next: GameState) =>
          expect(next.floor.enemies[0]?.pos).toEqual({ x: 1, y: 2 }),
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
    when: { desc: "その場で待つ", run: (s) => advance(s, wait) },
    yields: {
      desc: "敵が斜めに 1 歩近づく",
      run: (next: GameState) =>
        expect(next.floor.enemies[0]?.pos).toEqual({ x: 3, y: 3 }),
    },
  });

  specIt(spec, "enemy.fast", {
    given: {
      desc: "速い敵が 3 マス先にいる",
      run: () => fixture(["########", "#@...b.#", "########"]),
    },
    when: { desc: "その場で待つ", run: (s) => advance(s, wait) },
    yields: [
      {
        desc: "敵が 1 ターンで 2 歩近づく",
        run: (next: GameState) =>
          expect(next.floor.enemies[0]?.pos).toEqual({ x: 3, y: 1 }),
      },
      {
        desc: "力は持ち越さない",
        run: (next: GameState) => expect(next.floor.enemies[0]?.energy).toBe(0),
      },
    ],
  });
});
