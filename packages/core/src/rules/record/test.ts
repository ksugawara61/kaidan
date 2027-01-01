import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import type { GameState } from "../../domain/state/types.ts";
import { fixture, testItem, advance } from "../../rules/turn/fixture.ts";
import { type RunRecord, recordRun } from "./record.ts";
import { spec } from "./spec.ts";

const ENDED = 1_766_700_000_000;

/** 1 ターン待って、終わっていれば記録にする */
const waitAndRecord = (state: GameState) =>
  recordRun(advance(state, { type: "wait" }), ENDED);

describe("record", () => {
  specIt(spec, "dead", {
    given: {
      desc: "地下 3 階で、体力 1 のときにネズミの隣にいる",
      run: (): GameState => ({
        ...fixture(["#####", "#@r.#", "#####"], { playerHp: 1 }),
        depth: 3,
        seed: 42,
        bag: {
          ...fixture(["#####", "#@r.#", "#####"], { playerHp: 1 }).bag,
          inventory: [testItem("bread")],
        },
      }),
    },
    when: { desc: "待ってネズミに倒され、記録にする", run: waitAndRecord },
    yields: [
      {
        desc: "倒れた階・ターン・レベル・シードが残る",
        run: (record) =>
          expect(record).toMatchObject({
            seed: 42,
            status: "dead",
            depth: 3,
            turn: 1,
            level: 1,
            endedAt: ENDED,
          }),
      },
      {
        desc: "倒した敵の名前が倒れた理由になる",
        run: (record) => expect(record?.cause).toBe("ネズミ"),
      },
      {
        desc: "持っていた物の名前が残る",
        run: (record) => expect(record?.items).toEqual(["パン"]),
      },
    ],
  });

  specIt(spec, "starve", {
    given: {
      desc: "満腹度が 0 で体力が 1",
      run: (): GameState => ({
        ...fixture(["#####", "#@..#", "#####"], { playerHp: 1 }),
        fullness: 0,
      }),
    },
    when: { desc: "待って力尽き、記録にする", run: waitAndRecord },
    yields: {
      desc: "倒れた理由は空腹",
      run: (record: RunRecord | undefined) =>
        expect(record?.cause).toBe("空腹"),
    },
  });

  specIt(spec, "playing", {
    given: {
      desc: "まだ遊んでいる途中",
      run: () => fixture(["#####", "#@..#", "#####"]),
    },
    when: {
      desc: "記録にする",
      run: (state) => recordRun(state, ENDED),
    },
    yields: {
      desc: "記録はできない",
      run: (record: RunRecord | undefined) => expect(record).toBeUndefined(),
    },
  });

  specIt(spec, "haul.dead", {
    given: {
      desc: "岩角 3 つと獣の骨 2 つを集めて、体力 1 でネズミの隣にいる",
      run: (): GameState => ({
        ...fixture(["#####", "#@r.#", "#####"], { playerHp: 1 }),
        bag: {
          ...fixture(["#####", "#@r.#", "#####"], { playerHp: 1 }).bag,
          materials: { "rock-horn": 3, bone: 2 },
        },
      }),
    },
    when: { desc: "倒されて記録にする", run: waitAndRecord },
    yields: {
      desc: "持ち帰る素材は半分（岩角 1 つ・獣の骨 1 つ）",
      run: (record: RunRecord | undefined) =>
        expect(record?.materials).toEqual({ "rock-horn": 1, bone: 1 }),
    },
  });

  specIt(spec, "haul.cleared", {
    given: {
      desc: "岩角 3 つを集めてボスを討ち取った",
      run: (): GameState => ({
        ...fixture(["#####", "#@..#", "#####"]),
        bag: {
          ...fixture(["#####", "#@..#", "#####"]).bag,
          materials: { "rock-horn": 3 },
        },
        status: "cleared",
      }),
    },
    when: { desc: "記録にする", run: (s: GameState) => recordRun(s, ENDED) },
    yields: {
      desc: "集めた素材をすべて持ち帰る",
      run: (record: RunRecord | undefined) =>
        expect(record?.materials).toEqual({ "rock-horn": 3 }),
    },
  });
});
