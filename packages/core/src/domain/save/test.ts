import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { replay } from "../../rules/turn/game.ts";
import { deserialize, serialize } from "./save.ts";
import { spec } from "./spec.ts";

describe("save", () => {
  specIt(spec, "round-trip", {
    given: {
      desc: "進行中のゲームの状態がある",
      run: () => replay(3, [{ type: "wait" }, { type: "move", dir: "left" }]),
    },
    when: {
      desc: "文字列にして読み戻す",
      run: (state) => deserialize(serialize(state)),
    },
    yields: {
      desc: "元と同じ状態に戻る",
      run: (loaded, state) => expect(loaded).toEqual(state),
    },
  });

  specIt(spec, "broken-json", {
    when: { desc: "壊れた文字列を読む", run: () => deserialize("{oops") },
    yields: {
      desc: "セーブなしとして扱う",
      run: (loaded) => expect(loaded).toBeUndefined(),
    },
  });

  specIt(spec, "other-version", {
    when: {
      desc: "版の違うセーブを読む",
      run: () =>
        deserialize(JSON.stringify({ version: 999, map: {}, player: {} })),
    },
    yields: {
      desc: "セーブなしとして扱う",
      run: (loaded) => expect(loaded).toBeUndefined(),
    },
  });
});
