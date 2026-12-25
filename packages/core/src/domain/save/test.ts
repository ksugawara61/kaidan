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

  specIt(spec, "old-version", {
    given: {
      desc: "向きが入る前（版 2）のセーブがある",
      run: () => {
        const { facing: _facing, ...rest } = replay(3, [{ type: "wait" }]);
        return JSON.stringify({ ...rest, version: 2 });
      },
    },
    when: { desc: "そのセーブを読む", run: (json) => deserialize(json) },
    yields: {
      desc: "セーブなしとして扱う（新しい冒険になる）",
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
