import type { GameEvent } from "@kaidan/core";
import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { spec } from "./spec";
import { transformSharpen } from "./transform";

const work = (count: number, result?: "stopped" | "done") => ({
  events: [
    { type: "sharpen", count, total: 5, ...(result && { result }) },
  ] satisfies GameEvent[],
});

describe("dungeon-board", () => {
  specIt(spec, "sharpen.progress", {
    given: {
      desc: "5 手のうち 3 手目を研いでいるコマ",
      run: () => work(3),
    },
    when: { desc: "研いでいる様子の表示を出す", run: transformSharpen },
    yields: {
      desc: "「研いでいる 3 / 5」と出す",
      run: (text) => expect(text).toBe("研いでいる 3 / 5"),
    },
  });

  specIt(spec, "sharpen.result", {
    given: {
      desc: "研ぐ手が止まったコマか、研ぎ終えたコマ",
      run: () => [work(2, "stopped"), work(5, "done")],
    },
    when: {
      desc: "研いでいる様子の表示を出す",
      run: (lasts) => lasts.map(transformSharpen),
    },
    yields: {
      desc: "止まったことか、研ぎ終えたことを出す",
      run: (texts) => expect(texts).toEqual(["研ぐ手が止まった", "研ぎ終えた"]),
    },
  });

  specIt(spec, "sharpen.none", {
    given: {
      desc: "研いでいないコマか、まだ 1 手も進めていない",
      run: () => [{ events: [] }, undefined],
    },
    when: {
      desc: "研いでいる様子の表示を出す",
      run: (lasts) => lasts.map((l) => transformSharpen(l)),
    },
    yields: {
      desc: "何も出さない",
      run: (texts) => expect(texts).toEqual([undefined, undefined]),
    },
  });
});
