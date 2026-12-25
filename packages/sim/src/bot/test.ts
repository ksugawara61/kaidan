import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { chooseAction } from "./bot.ts";
import { fixture } from "./fixture.ts";
import { spec } from "./spec.ts";

describe("bot", () => {
  specIt(spec, "attack", {
    given: {
      desc: "斜め隣に敵がいる",
      run: () => fixture(["#####", "#@..#", "#.r.#", "#####"]),
    },
    when: { desc: "ボットが手を選ぶ", run: (s) => chooseAction(s) },
    yields: {
      desc: "敵の方向へ動いて殴る",
      run: (action) =>
        expect(action).toEqual({ type: "move", dir: "down-right" }),
    },
  });

  specIt(spec, "descend", {
    given: {
      desc: "階段の上にいる",
      run: () => {
        const s = fixture(["####", "#>.#", "####"]);
        return { ...s, player: { ...s.player, pos: { x: 1, y: 1 } } };
      },
    },
    when: { desc: "ボットが手を選ぶ", run: (s) => chooseAction(s) },
    yields: {
      desc: "階段を降りる",
      run: (action) => expect(action).toEqual({ type: "descend" }),
    },
  });

  specIt(spec, "to-stairs", {
    given: {
      desc: "壁の向こうに階段が見えている",
      run: () => fixture(["######", "#@#>.#", "#....#", "######"]),
    },
    when: { desc: "ボットが手を選ぶ", run: (s) => chooseAction(s) },
    yields: {
      desc: "壁を回り込む最短経路の 1 歩目へ動く",
      run: (action) => expect(action).toEqual({ type: "move", dir: "down" }),
    },
  });

  specIt(spec, "explore", {
    given: {
      desc: "階段がまだ見えておらず、まだ見ていない所がある",
      run: () => {
        const s = fixture(["######", "#@...#", "######"]);
        const explored = s.explored.map((_, i) => i % 6 !== 4);
        return { ...s, explored };
      },
    },
    when: { desc: "ボットが手を選ぶ", run: (s) => chooseAction(s) },
    yields: {
      desc: "まだ見ていない所へ向かう",
      run: (action) => expect(action).toEqual({ type: "move", dir: "right" }),
    },
  });
});
