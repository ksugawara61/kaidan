import type { Action, GameEvent, GameState, LastStep } from "@kaidan/core";
import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { spec } from "./spec";
import { type BeatsView, transformBeats } from "./transform";

/** ターンだけで見分ける盤面 */
const at = (turn: number) => ({ turn }) as unknown as GameState;
const attack = { type: "attack", dir: "right" } as const satisfies Action;
const hit = (attacker: number, target: number): GameEvent[] => [
  {
    type: "attack",
    attacker,
    from: { x: 0, y: 0 },
    to: { x: 1, y: 0 },
    target,
  },
  { type: "damage", target, pos: { x: 1, y: 0 }, amount: 2 },
];
const pause = (turn: number): GameEvent => ({ type: "pause", state: at(turn) });
const step = (events: GameEvent[]): LastStep => ({
  action: attack,
  previous: at(0),
  events,
});
const sum = (holds: number[]) => holds.reduce((a, b) => a + b, 0);

describe("dungeon-playback", () => {
  specIt(spec, "beats.single", {
    given: {
      desc: "区切りのない手（歩いただけ・倒しただけ）",
      run: () => step(hit(0, 1)),
    },
    when: { desc: "コマに分ける", run: (last) => transformBeats(at(1), last) },
    yields: {
      desc: "今の状態の 1 コマだけで、待たずに見せる（今までと同じ）",
      run: (beats) =>
        expect(beats).toEqual([
          { game: at(1), last: step(hit(0, 1)), hold: 0 },
        ]),
    },
  });

  specIt(spec, "beats.enemy", {
    given: {
      desc: "プレイヤーが殴り、区切りのあと敵が殴り返した手",
      run: () => step([...hit(0, 1), pause(0), ...hit(1, 0), pause(0)]),
    },
    when: { desc: "コマに分ける", run: (last) => transformBeats(at(1), last) },
    yields: [
      {
        desc: "1 コマ目は区切りの盤面で、プレイヤーの攻撃だけを見せる（行動と 1 手前の状態はその手のまま）",
        run: ([first]) =>
          expect(first).toMatchObject({
            game: at(0),
            last: { action: attack, previous: at(0), events: hit(0, 1) },
          }),
      },
      {
        desc: "2 コマ目は今の状態で、敵の攻撃だけを見せる（1 手前は区切りの盤面、行動は待つ）",
        run: (beats) => {
          expect(beats).toHaveLength(2);
          expect(beats[1]).toMatchObject({
            game: at(1),
            last: { action: { type: "wait" }, events: hit(1, 0) },
          });
          expect(beats[1]?.last.previous).toBe(beats[0]?.game);
        },
      },
      {
        desc: "1 コマ目はプレイヤーの行動を見せ終えるまで待ち、最後のコマは待たない",
        run: (beats) => {
          expect(beats[0]?.hold).toBeGreaterThan(0);
          expect(beats[1]?.hold).toBe(0);
        },
      },
    ],
  });

  specIt(spec, "beats.tail", {
    given: {
      desc: "プレイヤーが殴り、区切りのあと何も起きなかった（敵が歩いただけ）手",
      run: () => step([...hit(0, 1), pause(0)]),
    },
    when: { desc: "コマに分ける", run: (last) => transformBeats(at(1), last) },
    yields: {
      desc: "区切りで分けず、今の状態の 1 コマで見せる（敵が歩くだけの手は待たせない）",
      run: (beats) =>
        expect(beats).toEqual([
          {
            game: at(1),
            last: { action: attack, previous: at(0), events: hit(0, 1) },
            hold: 0,
          },
        ]),
    },
  });

  specIt(spec, "beats.cap", {
    given: {
      desc: "区切りが多く、待つ長さを足すと上限を超える手",
      run: () =>
        step([
          ...hit(0, 1),
          pause(0),
          ...Array.from({ length: 20 }, (_e, i) => [
            ...hit(i + 1, 0),
            pause(0),
          ]).flat(),
          ...hit(30, 0),
        ]),
    },
    when: { desc: "コマに分ける", run: (last) => transformBeats(at(1), last) },
    yields: {
      desc: "1 手の待つ長さの合計を上限に収める",
      run: (beats: BeatsView) => {
        expect(beats).toHaveLength(22);
        expect(sum(beats.map((b) => b.hold))).toBeLessThanOrEqual(2600);
      },
    },
  });

  specIt(spec, "beats.sharpen", {
    given: {
      desc: "5 手かけて研いだ手",
      run: () =>
        step([
          ...[1, 2, 3, 4, 5].flatMap((count): GameEvent[] => [
            { type: "sharpen", count, total: 5 },
            pause(count - 1),
          ]),
          { type: "sharpen", count: 5, total: 5, result: "done" },
        ]),
    },
    when: { desc: "コマに分ける", run: (last) => transformBeats(at(5), last) },
    yields: {
      desc: "研ぐ 1 手ずつのコマになり、それぞれ敵が近づくのが分かる長さだけ待つ",
      run: (beats: BeatsView) => {
        expect(beats.map((b) => b.game.turn)).toEqual([0, 1, 2, 3, 4, 5]);
        expect(beats.slice(0, -1).every((b) => b.hold >= 400)).toBe(true);
      },
    },
  });
});
