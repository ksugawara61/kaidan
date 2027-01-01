import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import type { Trap } from "../../domain/game/sub-domains/floor/sub-domains/trap/types.ts";
import type { GameState } from "../../domain/game/types.ts";
import { fixture, advance } from "../turn/fixture.ts";
import { spec } from "./spec.ts";

const ROOM = ["#######", "#@....#", "#######"];
const withTraps = (state: GameState, traps: Trap[]): GameState => ({
  ...state,
  floor: { ...state.floor, traps },
});
const right = { type: "move", dir: "right" } as const;

describe("trap-rules", () => {
  specIt(spec, "step.poison", {
    given: {
      desc: "右隣に見つかっていない毒矢の罠がある",
      run: () =>
        withTraps(fixture(ROOM), [
          { pos: { x: 2, y: 1 }, kind: "poison", found: false },
        ]),
    },
    when: { desc: "右へ歩く", run: (s) => advance(s, right) },
    yields: [
      {
        desc: "罠が見つかり、体力と攻撃力が下がる",
        run: (next) => {
          expect(next.floor.traps[0]?.found).toBe(true);
          expect(next.hero.player).toMatchObject({ hp: 17, atk: 3 });
        },
      },
      {
        desc: "踏んだと記録に出る",
        run: (next: GameState) =>
          expect(next.log).toContain("毒矢の罠を踏んだ！"),
      },
    ],
  });

  specIt(spec, "step.pit", {
    given: {
      desc: "右隣に落とし穴がある",
      run: () =>
        withTraps(fixture(ROOM), [
          { pos: { x: 2, y: 1 }, kind: "pit", found: false },
        ]),
    },
    when: { desc: "右へ歩く", run: (s) => advance(s, right) },
    yields: [
      {
        desc: "次の階へ落ちる",
        run: (next) => {
          expect(next.depth).toBe(2);
          expect(next.log).toContain("地下 2 階に落ちた。");
        },
      },
      {
        desc: "落ちた分だけ傷つく",
        run: (next: GameState) => expect(next.hero.player.hp).toBe(17),
      },
    ],
  });

  specIt(spec, "search", {
    given: {
      desc: "隣に見つかっていない罠と、2 マス先にも罠がある",
      run: () =>
        withTraps(fixture(ROOM), [
          { pos: { x: 2, y: 1 }, kind: "warp", found: false },
          { pos: { x: 3, y: 1 }, kind: "warp", found: false },
        ]),
    },
    when: { desc: "周りを調べる", run: (s) => advance(s, { type: "search" }) },
    yields: [
      {
        desc: "隣の罠だけ見つかる",
        run: (next) =>
          expect(next.floor.traps.map((t) => t.found)).toEqual([true, false]),
      },
      {
        desc: "手番を使う",
        run: (next: GameState) => expect(next.turn).toBe(1),
      },
    ],
  });
});
