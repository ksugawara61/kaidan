import {
  type GameState,
  NO_INPUT,
  newGame,
  parseTiled,
  step,
} from "@kaidan/dochu-core";
import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { spec } from "./spec";
import { transformFeel, transformHud, transformInput } from "./transform";

/** 主人公の右隣に化け狸、その先に小判とゴールがある平らな面 */
const STAGE = parseTiled({
  width: 8,
  height: 3,
  tilewidth: 16,
  layers: [
    {
      type: "tilelayer",
      name: "地形",
      data: [...Array(16).fill(0), ...Array(8).fill(1)],
    },
    {
      type: "objectgroup",
      name: "置き物",
      objects: [
        { class: "player", x: 24, y: 32, width: 0, height: 0 },
        { class: "tanuki", x: 56, y: 32, width: 0, height: 0 },
        { class: "koban", x: 88, y: 32, width: 0, height: 0 },
        { class: "goal", x: 120, y: 32, width: 0, height: 0 },
      ],
    },
  ],
});

const start = (): GameState => newGame(STAGE);

describe("road", () => {
  specIt(spec, "hud", {
    given: {
      desc: "体力 2 で 120 両持っている",
      run: () => {
        const s = start();
        return { ...s, score: 120, player: { ...s.player, hp: 2 } };
      },
    },
    when: {
      desc: "体力と点を表示する形にする",
      run: (s) => transformHud(s, { maxHp: 3 }),
    },
    yields: [
      {
        desc: "3 つのうち 2 つが埋まったハートになる",
        run: (hud) => {
          expect(hud.hearts).toEqual([true, true, false]);
        },
      },
      {
        desc: "点は 5 桁にそろえる",
        run: (hud) => {
          expect(hud.score).toBe("00120");
        },
      },
    ],
  });

  specIt(spec, "feel.hit", {
    given: {
      desc: "主人公が敵に触れて体力が減った",
      run: () => {
        const s = start();
        return { before: s, after: { ...s, player: { ...s.player, hp: 2 } } };
      },
    },
    when: {
      desc: "手応えを決める",
      run: ({ before, after }) => transformFeel(before, after),
    },
    yields: {
      desc: "強い手応えになる",
      run: (feel: string | undefined) => {
        expect(feel).toBe("heavy");
      },
    },
  });

  specIt(spec, "feel.strike", {
    given: {
      desc: "刀が敵に当たった",
      run: () => {
        const s = start();
        const hurt = s.enemies.map((e) => ({ ...e, hurt: 10 }));
        return { before: s, after: { ...s, enemies: hurt } };
      },
    },
    when: {
      desc: "手応えを決める",
      run: ({ before, after }) => transformFeel(before, after),
    },
    yields: {
      desc: "中くらいの手応えになる",
      run: (feel: string | undefined) => {
        expect(feel).toBe("medium");
      },
    },
  });

  specIt(spec, "feel.koban", {
    given: {
      desc: "小判を拾った",
      run: () => {
        const s = start();
        return { before: s, after: { ...s, score: 10 } };
      },
    },
    when: {
      desc: "手応えを決める",
      run: ({ before, after }) => transformFeel(before, after),
    },
    yields: {
      desc: "軽い手応えになる",
      run: (feel: string | undefined) => {
        expect(feel).toBe("light");
      },
    },
  });

  specIt(spec, "feel.none", {
    given: {
      desc: "何も起きていない",
      run: () => {
        const s = start();
        return { before: s, after: step(STAGE, s, NO_INPUT) };
      },
    },
    when: {
      desc: "手応えを決める",
      run: ({ before, after }) => transformFeel(before, after),
    },
    yields: {
      desc: "手応えはない",
      run: (feel: string | undefined) => {
        expect(feel).toBeUndefined();
      },
    },
  });

  specIt(spec, "input.button", {
    given: { desc: "何も押していない", run: () => NO_INPUT },
    when: {
      desc: "画面の跳ぶボタンを押して、離す",
      run: (input) => {
        const down = transformInput(input, { key: "jump", down: true });
        return { down, up: transformInput(down, { key: "jump", down: false }) };
      },
    },
    yields: [
      {
        desc: "押している間だけ跳ぶが入る",
        run: ({ down, up }) => {
          expect(down).toEqual({ ...NO_INPUT, jump: true });
          expect(up).toEqual(NO_INPUT);
        },
      },
    ],
  });

  specIt(spec, "input.keyboard", {
    given: { desc: "何も押していない", run: () => NO_INPUT },
    when: {
      desc: "キーボードの矢印・Z・X・C を押す",
      run: (input) =>
        ["ArrowRight", "z", "X", "c"].reduce(
          (i, key) => transformInput(i, { key, down: true }),
          input,
        ),
    },
    yields: {
      desc: "右・跳ぶ・斬る・投げるが入る",
      run: (input: typeof NO_INPUT) => {
        expect(input).toEqual({
          left: false,
          right: true,
          jump: true,
          attack: true,
          throw: true,
        });
      },
    },
  });

  specIt(spec, "input.unknown", {
    given: { desc: "何も押していない", run: () => NO_INPUT },
    when: {
      desc: "使わないキーを押す",
      run: (input) => ({
        input,
        next: transformInput(input, { key: "Shift", down: true }),
      }),
    },
    yields: {
      desc: "入力は変わらない（同じものを返す）",
      run: ({
        input,
        next,
      }: {
        input: typeof NO_INPUT;
        next: typeof NO_INPUT;
      }) => {
        expect(next).toBe(input);
      },
    },
  });
});
