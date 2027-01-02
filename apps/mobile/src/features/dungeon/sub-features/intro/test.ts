import type { GameState, GameSummary, LastStep } from "@kaidan/core";
import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { spec } from "./spec";
import { type IntroView, transformIntro } from "./transform";

/** 霜の坑道の depth 階の、画面に出す値（登場シーンが見る所だけ）。boss はその階のボス */
const summary = (depth: number, boss?: string) =>
  ({
    dungeonName: "霜の坑道",
    depth,
    boss: boss && {
      name: boss,
      hp: 280,
      maxHp: 280,
      awake: false,
      enraged: false,
      stunned: false,
      broken: "",
    },
  }) as unknown as GameSummary;

/** depth 階から進めた 1 手 */
const stepFrom = (depth: number): LastStep => ({
  action: { type: "descend" },
  previous: { depth } as unknown as GameState,
  events: [],
});

const decide = ([s, last]: readonly [GameSummary, LastStep | undefined]) =>
  transformIntro(s, last);

const none = (view: IntroView | undefined) => expect(view).toBeUndefined();

describe("dungeon-intro", () => {
  specIt(spec, "arrive", {
    given: {
      desc: "この 1 手でボスのいる最下階に降りた",
      run: () => [summary(13, "霜の大狼"), stepFrom(12)] as const,
    },
    when: { desc: "登場シーンを流すかを決める", run: decide },
    yields: {
      desc: "ボスの名前とダンジョンの名前を出す",
      run: (view: IntroView | undefined) =>
        expect(view).toEqual({ name: "霜の大狼", place: "霜の坑道" }),
    },
  });

  specIt(spec, "fighting", {
    given: {
      desc: "最下階でボスと戦っている（この 1 手では階が変わっていない）",
      run: () => [summary(13, "霜の大狼"), stepFrom(13)] as const,
    },
    when: { desc: "登場シーンを流すかを決める", run: decide },
    yields: { desc: "流さない", run: none },
  });

  specIt(spec, "resume", {
    given: {
      desc: "最下階で中断し、「続きから」で戻った（最後の 1 手がない）",
      run: () => [summary(13, "霜の大狼"), undefined] as const,
    },
    when: { desc: "登場シーンを流すかを決める", run: decide },
    yields: { desc: "流さない", run: none },
  });

  specIt(spec, "no-boss", {
    given: {
      desc: "ボスのいない階に降りた",
      run: () => [summary(12), stepFrom(11)] as const,
    },
    when: { desc: "登場シーンを流すかを決める", run: decide },
    yields: { desc: "流さない", run: none },
  });
});
