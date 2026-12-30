import type { GameState } from "@kaidan/core";
import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { spec } from "./spec";
import { transformWarning, type WarningView } from "./transform";

const fight = (
  telegraph?: NonNullable<GameState["boss"]>["telegraph"],
): Pick<GameState, "boss"> => ({
  boss: {
    stunned: 0,
    cooldown: 0,
    enraged: false,
    resisted: {},
    ...(telegraph ? { telegraph } : {}),
  },
});

const CELLS = [
  { x: 3, y: 2 },
  { x: 3, y: 3 },
];

describe("dungeon-warning", () => {
  specIt(spec, "telegraph.soon", {
    given: {
      desc: "ボスが突進を予告していて、次の手番で放つ",
      run: () => fight({ move: "charge", cells: CELLS, wait: 1, dir: "left" }),
    },
    when: { desc: "赤く塗る床を決める", run: transformWarning },
    yields: [
      {
        desc: "予告のマスがそのまま並ぶ",
        run: (view: WarningView | undefined) =>
          expect(view?.cells).toEqual(CELLS),
      },
      {
        desc: "次の手番で放つので濃く塗る",
        run: (view: WarningView | undefined) => expect(view?.soon).toBe(true),
      },
    ],
  });

  specIt(spec, "telegraph.later", {
    given: {
      desc: "ボスが火の息を溜めていて、放つのは 2 手後",
      run: () => fight({ move: "breath", cells: CELLS, wait: 2, dir: "left" }),
    },
    when: { desc: "赤く塗る床を決める", run: transformWarning },
    yields: {
      desc: "薄く塗る",
      run: (view: WarningView | undefined) => expect(view?.soon).toBe(false),
    },
  });

  specIt(spec, "telegraph.none", {
    given: { desc: "ボスが予告していない", run: () => fight() },
    when: { desc: "赤く塗る床を決める", run: transformWarning },
    yields: {
      desc: "何も塗らない",
      run: (view: WarningView | undefined) => expect(view).toBeUndefined(),
    },
  });
});
