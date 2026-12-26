import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import type { Input, Player, Stage } from "../../domain/state/types.ts";
import { TUNING } from "../../domain/tuning/tuning.ts";
import { inputOf, stageOf } from "../../rules/game/fixture.ts";
import { newGame } from "../../rules/game/new-game.ts";
import { act, slashBox } from "./actions.ts";
import { movePlayer } from "./move.ts";
import { spec } from "./spec.ts";

const FLAT = stageOf([
  "....................",
  "....................",
  "....................",
  "....................",
  "....................",
  "..P........G........",
  "####################",
]);

const CLIFF = stageOf([
  "..........",
  "..........",
  "..........",
  ".P.......G",
  "###.......",
  "..........",
  "..........",
  "..........",
]);

/** 地面に降ろしてから始める */
const standing = (stage: Stage, facing: 1 | -1 = 1): Player => {
  const start = { ...newGame(stage).player, facing };
  return simulate(stage, start, Array(10).fill(inputOf())).at(-1) ?? start;
};

/** 入力を 1 フレームずつ渡し、毎フレームの主人公を返す */
const simulate = (stage: Stage, start: Player, inputs: readonly Input[]) =>
  inputs.reduce<{ player: Player; previous: Input; trail: Player[] }>(
    ({ player, previous, trail }, input) => {
      const next = movePlayer(stage.map, player, input, previous);
      return { player: next, previous: input, trail: [...trail, next] };
    },
    { player: start, previous: inputOf(), trail: [] },
  ).trail;

const peak = (trail: readonly Player[], start: Player) =>
  start.y - Math.min(...trail.map((p) => p.y));

describe("player", () => {
  specIt(spec, "run", {
    given: { desc: "地面に立っている", run: () => standing(FLAT, -1) },
    when: {
      desc: "右を押し続ける",
      run: (start) =>
        simulate(FLAT, start, Array(20).fill(inputOf({ right: true }))),
    },
    yields: [
      {
        desc: "右へ進み、速さは上限で止まる",
        run: (trail: Player[], start: Player) => {
          const last = trail.at(-1);
          expect(last?.x).toBeGreaterThan(start.x);
          expect(last?.vx).toBe(TUNING.maxRun);
        },
      },
      {
        desc: "右を向く",
        run: (trail: Player[]) => {
          expect(trail.at(-1)?.facing).toBe(1);
        },
      },
    ],
  });

  specIt(spec, "jump.high", {
    given: { desc: "地面に立っている", run: () => standing(FLAT) },
    when: {
      desc: "跳ぶを押し続ける",
      run: (start) =>
        simulate(FLAT, start, Array(60).fill(inputOf({ jump: true }))),
    },
    yields: {
      desc: "3 マスより高く跳び、地面に戻る",
      run: (trail: Player[], start: Player) => {
        expect(peak(trail, start)).toBeGreaterThan(48);
        expect(trail.at(-1)?.y).toBe(start.y);
        expect(trail.at(-1)?.onGround).toBe(true);
      },
    },
  });

  specIt(spec, "jump.short", {
    given: { desc: "地面に立っている", run: () => standing(FLAT) },
    when: {
      desc: "跳ぶをすぐ離す",
      run: (start) =>
        simulate(FLAT, start, [
          inputOf({ jump: true }),
          ...Array(40).fill(inputOf()),
        ]),
    },
    yields: {
      desc: "押し続けたときより低く跳ぶ",
      run: (trail: Player[], start: Player) => {
        expect(peak(trail, start)).toBeGreaterThan(0);
        expect(peak(trail, start)).toBeLessThan(20);
      },
    },
  });

  specIt(spec, "jump.coyote", {
    given: {
      desc: "崖から歩いて落ちた直後",
      run: () => {
        const trail = simulate(
          CLIFF,
          standing(CLIFF),
          Array(30).fill(inputOf({ right: true })),
        );
        const left = trail.findIndex((p) => !p.onGround);
        const after = trail[left + 2];
        if (!after) throw new Error("崖から落ちていない");
        return after;
      },
    },
    when: {
      desc: "跳ぶを押す",
      run: (start) => simulate(CLIFF, start, [inputOf({ jump: true })]),
    },
    yields: {
      desc: "空中でも跳べる",
      run: (trail: Player[]) => {
        expect(trail[0]?.vy).toBeLessThan(0);
      },
    },
  });

  specIt(spec, "jump.buffer", {
    given: {
      desc: "着地の少し前",
      run: () => {
        const start = standing(FLAT);
        const trail = simulate(
          FLAT,
          start,
          Array(80).fill(inputOf({ jump: true })),
        );
        const landing = trail.findIndex((p, i) => i > 5 && p.onGround);
        const before = trail[landing - 3];
        if (!before) throw new Error("着地していない");
        return before;
      },
    },
    when: {
      desc: "跳ぶを押す",
      run: (before) =>
        simulate(FLAT, before, [
          inputOf({ jump: true }),
          ...Array(5).fill(inputOf({ jump: true })),
        ]),
    },
    yields: {
      desc: "着地したときに跳ぶ",
      run: (trail: Player[]) => {
        expect(trail.some((p) => p.vy < -TUNING.jumpCut)).toBe(true);
      },
    },
  });

  specIt(spec, "slash", {
    given: { desc: "右を向いて立っている", run: () => standing(FLAT) },
    when: {
      desc: "攻撃を押す",
      run: (start) =>
        Array.from({ length: 40 }).reduce<{
          p: Player;
          slashes: number;
          boxes: number[];
        }>(
          ({ p, slashes, boxes }, _, i) => {
            const previous = inputOf({ attack: i > 0 });
            const { player } = act(p, inputOf({ attack: true }), previous, {
              flying: 0,
              nextId: 0,
            });
            const box = slashBox(player);
            return {
              p: player,
              slashes: slashes + (player.slash === TUNING.slash ? 1 : 0),
              boxes: box ? [...boxes, box.x] : boxes,
            };
          },
          { p: start, slashes: 0, boxes: [] },
        ),
    },
    yields: [
      {
        desc: "振っている途中だけ右に刀の当たりが出る",
        run: ({ boxes }, start) => {
          const [from, to] = TUNING.slashActive;
          expect(boxes).toHaveLength(to - from + 1);
          boxes.forEach((x) => expect(x).toBe(start.x + start.w));
        },
      },
      {
        desc: "押し続けても 1 回しか振らない",
        run: ({ slashes }) => {
          expect(slashes).toBe(1);
        },
      },
    ],
  });

  specIt(spec, "throw", {
    given: { desc: "左を向いて立っている", run: () => standing(FLAT, -1) },
    when: {
      desc: "投げるを押す",
      run: (start) => {
        const first = act(start, inputOf({ throw: true }), inputOf(), {
          flying: 0,
          nextId: 7,
        });
        const again = act(first.player, inputOf({ throw: true }), inputOf(), {
          flying: 1,
          nextId: 8,
        });
        return { first, again };
      },
    },
    yields: [
      {
        desc: "左へ飛ぶ手裏剣を出す",
        run: ({ first }) => {
          expect(first.thrown?.id).toBe(7);
          expect(first.thrown?.vx).toBeLessThan(0);
        },
      },
      {
        desc: "間を空けないと次は投げられない",
        run: ({ again }) => {
          expect(again.thrown).toBeUndefined();
        },
      },
    ],
  });

  specIt(spec, "throw.limit", {
    given: {
      desc: "手裏剣が上限の数だけ飛んでいる",
      run: () => ({ start: standing(FLAT), flying: TUNING.maxProjectiles }),
    },
    when: {
      desc: "投げるを押す",
      run: ({ start, flying }) =>
        act(start, inputOf({ throw: true }), inputOf(), { flying, nextId: 0 }),
    },
    yields: {
      desc: "手裏剣は出ない",
      run: ({ thrown }: { thrown?: unknown }) => {
        expect(thrown).toBeUndefined();
      },
    },
  });
});
