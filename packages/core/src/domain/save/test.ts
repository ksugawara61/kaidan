import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { replay, step } from "../../rules/turn/game.ts";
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

  specIt(spec, "migrate.v1", {
    given: {
      desc: "レベルが入る前（版 1）のセーブがある",
      run: () => {
        const {
          level: _level,
          xp: _xp,
          ...rest
        } = replay(3, [{ type: "wait" }]);
        return JSON.stringify({ ...rest, version: 1 });
      },
    },
    when: { desc: "そのセーブを読む", run: (json) => deserialize(json) },
    yields: [
      {
        desc: "Lv 1・経験値 0 として読める",
        run: (loaded) =>
          expect(loaded).toMatchObject({ version: 2, level: 1, xp: 0 }),
      },
      {
        desc: "そのまま続きを遊べる",
        run: (loaded) => {
          if (!loaded) throw new Error("not loaded");
          expect(step(loaded, { type: "wait" }).turn).toBe(loaded.turn + 1);
        },
      },
    ],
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
