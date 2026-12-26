import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import type { GameState, Input, Stage } from "../../domain/state/types.ts";
import { TUNING } from "../../domain/tuning/tuning.ts";
import { inputOf, stageOf } from "./fixture.ts";
import { newGame } from "./new-game.ts";
import { spec } from "./spec.ts";
import { step } from "./step.ts";

const ROAD = stageOf([
  "..............",
  "..............",
  ".P....o.....G.",
  "##############",
]);

const PIT = stageOf([
  ".............G",
  ".P............",
  "#####...######",
  "..............",
]);

const TANUKI = stageOf(["..............", ".P.T.........G", "##############"]);

/** 入力を順に渡して、毎フレームの状態を返す */
const play = (stage: Stage, start: GameState, inputs: readonly Input[]) =>
  inputs.reduce<GameState[]>(
    (trail, input) => [...trail, step(stage, trail.at(-1) ?? start, input)],
    [],
  );

const settle = (stage: Stage) =>
  play(stage, newGame(stage), Array(10).fill(inputOf())).at(-1) ??
  newGame(stage);

/** 攻撃を押す・離すを繰り返す */
const mash = (frames: number) =>
  Array.from({ length: frames }, (_, i) => inputOf({ attack: i % 20 === 0 }));

describe("game", () => {
  specIt(spec, "start", {
    given: { desc: "主人公・化け狸・小判・ゴールを置いた面", run: () => ROAD },
    when: { desc: "始める", run: (stage) => newGame(stage) },
    yields: [
      {
        desc: "置いた所に足元を合わせて並ぶ",
        run: (state) => {
          expect(state.player.y + state.player.h).toBe(48);
          expect(state.player.x + state.player.w / 2).toBe(24);
          expect(state.kobans).toHaveLength(1);
          expect(state.goal.y + state.goal.h).toBe(48);
        },
      },
      {
        desc: "体力は最大で、点は 0",
        run: (state) => {
          expect(state.player.hp).toBe(TUNING.playerHp);
          expect(state.score).toBe(0);
          expect(state.status).toBe("playing");
        },
      },
    ],
  });

  specIt(spec, "clear", {
    given: { desc: "ゴールの手前に立っている", run: () => settle(ROAD) },
    when: {
      desc: "右へ走り続ける",
      run: (start) =>
        play(ROAD, start, Array(200).fill(inputOf({ right: true }))),
    },
    yields: [
      {
        desc: "途中の小判を拾って点が入る",
        run: (trail: GameState[]) => {
          expect(trail.at(-1)?.score).toBe(TUNING.kobanScore);
        },
      },
      {
        desc: "ゴールに触れると面クリアになる",
        run: (trail: GameState[]) => {
          expect(trail.at(-1)?.status).toBe("cleared");
        },
      },
    ],
  });

  specIt(spec, "defeat.score", {
    given: { desc: "化け狸が目の前にいる", run: () => settle(TANUKI) },
    when: { desc: "刀を振る", run: (start) => play(TANUKI, start, mash(120)) },
    yields: {
      desc: "2 回当てると倒れて点が入り、しばらくして消える",
      run: (trail: GameState[]) => {
        const last = trail.at(-1);
        expect(last?.score).toBe(TUNING.enemyScore);
        expect(last?.enemies).toEqual([]);
        expect(last?.status).toBe("playing");
      },
    },
  });

  specIt(spec, "lost.pit", {
    given: { desc: "穴の手前に立っている", run: () => settle(PIT) },
    when: {
      desc: "右へ走り続ける",
      run: (start) =>
        play(PIT, start, Array(120).fill(inputOf({ right: true }))),
    },
    yields: {
      desc: "穴の底より下に落ちると負けになる",
      run: (trail: GameState[]) => {
        expect(trail.at(-1)?.status).toBe("lost");
      },
    },
  });

  specIt(spec, "lost.hp", {
    given: {
      desc: "体力 1 で化け狸が近づいてくる",
      run: () => {
        const s = settle(TANUKI);
        return { ...s, player: { ...s.player, hp: 1 } };
      },
    },
    when: {
      desc: "何もしないで待つ",
      run: (start) => play(TANUKI, start, Array(120).fill(inputOf())),
    },
    yields: [
      {
        desc: "触れられると負けになる",
        run: (trail: GameState[]) => {
          expect(trail.at(-1)?.status).toBe("lost");
        },
      },
      {
        desc: "負けたあとは状態が動かない",
        run: (trail: GameState[]) => {
          const lost = trail.findIndex((s) => s.status === "lost");
          const at = trail[lost];
          expect({ ...trail.at(-1), frame: 0 }).toEqual({ ...at, frame: 0 });
        },
      },
    ],
  });
});
