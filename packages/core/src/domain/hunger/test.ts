import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import type { GameState } from "../../domain/state/types.ts";
import { fixture } from "../../rules/turn/fixture.ts";
import { step } from "../../rules/turn/game.ts";
import { digest, eat, HUNGER } from "./hunger.ts";
import { spec } from "./spec.ts";

const wait = { type: "wait" } as const;
const waitTimes = (s: GameState, n: number): GameState =>
  Array.from({ length: n }).reduce<GameState>((acc) => step(acc, wait), s);

describe("hunger", () => {
  specIt(spec, "digest", {
    when: {
      desc: "ターンが進む",
      run: () =>
        [digest(50, 9), digest(50, 10), digest(HUNGER.warn + 1, 20)] as const,
    },
    yields: [
      {
        desc: "10 ターンごとに満腹度が 1 減る",
        run: ([odd, tenth]) => {
          expect(odd.fullness).toBe(50);
          expect(tenth.fullness).toBe(49);
        },
      },
      {
        desc: "減ってきたらログを出す",
        run: ([, , warned]) =>
          expect(warned.message).toBe("お腹が減ってきた。"),
      },
    ],
  });

  specIt(spec, "eat", {
    when: {
      desc: "満腹度が最大に近いときに大きく食べる",
      run: () => eat({ fullness: 90, maxFullness: 100 }, 100),
    },
    yields: {
      desc: "最大で止まる",
      run: (fullness) => expect(fullness).toBe(100),
    },
  });

  specIt(spec, "starve", {
    given: {
      desc: "満腹度が 0",
      run: () => fixture(["###", "#@#", "###"], { fullness: 0, playerHp: 12 }),
    },
    when: {
      desc: "何ターンか過ごす",
      run: (s) => [waitTimes(s, 10), waitTimes(s, 12)] as const,
    },
    yields: [
      {
        desc: "毎ターン体力が 1 減り、自然には回復しない",
        run: ([ten]) => expect(ten.player.hp).toBe(2),
      },
      {
        desc: "空腹のまま体力が尽きると力尽きる",
        run: ([, twelve]) => expect(twelve.status).toBe("dead"),
      },
    ],
  });
});
