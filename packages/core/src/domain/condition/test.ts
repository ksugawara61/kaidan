import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import type { Actor } from "../../domain/state/types.ts";
import {
  addCondition,
  CONDITIONS,
  conditionNames,
  shiftSpeed,
  tickConditions,
} from "./conditions.ts";
import { spec } from "./spec.ts";

const actor = (conditions: Actor["conditions"] = {}): Actor => ({
  id: 1,
  pos: { x: 0, y: 0 },
  hp: 10,
  maxHp: 10,
  atk: 1,
  def: 0,
  conditions,
});

describe("condition", () => {
  specIt(spec, "add", {
    given: { desc: "鈍足にかかっている", run: () => actor({ slow: 4 }) },
    when: { desc: "倍速をかける", run: (a) => addCondition(a, "fast") },
    yields: [
      {
        desc: "鈍足が消えて倍速だけになる",
        run: (a) => expect(conditionNames(a)).toEqual(["倍速"]),
      },
      {
        desc: "続くターン数は倍速の決まりの数",
        run: (a: Actor) =>
          expect(a.conditions?.fast).toBe(CONDITIONS.fast.turns),
      },
    ],
  });

  specIt(spec, "tick", {
    given: {
      desc: "眠りが残り 1、混乱が残り 3",
      run: () => actor({ sleep: 1, confused: 3 }),
    },
    when: { desc: "1 ターン進める", run: (a) => tickConditions(a) },
    yields: [
      {
        desc: "眠りが切れたと分かる",
        run: ({ ended }) => expect(ended).toEqual(["sleep"]),
      },
      {
        desc: "混乱は残り 2 になる",
        run: ({ actor: a }) => expect(a.conditions).toEqual({ confused: 2 }),
      },
    ],
  });

  specIt(spec, "speed", {
    given: { desc: "ふつうの速さの敵", run: () => actor() },
    when: {
      desc: "倍速・鈍足をかけて速さを求める",
      run: (a) => [
        shiftSpeed("normal", addCondition(a, "fast")),
        shiftSpeed("normal", addCondition(a, "slow")),
      ],
    },
    yields: {
      desc: "倍速なら速い、鈍足なら遅いになる",
      run: (speeds) => expect(speeds).toEqual(["fast", "slow"]),
    },
  });
});
