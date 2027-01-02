import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import {
  addTrophy,
  type Bestiary,
  EMPTY_BESTIARY,
  type Measure,
  parseBestiary,
} from "./index.ts";
import { spec } from "./spec.ts";

const at = (height: number, key: string): Measure => ({
  height,
  weight: height * 3,
  key,
});

const ONCE = addTrophy(EMPTY_BESTIARY, "horned-beast", at(250, "1:1"));

describe("bestiary", () => {
  specIt(spec, "add", {
    given: { desc: "岩角の獣を 1 回倒した図鑑", run: () => ONCE },
    when: {
      desc: "もっと大きい岩角の獣と、もっと小さい岩角の獣を倒した回を足す",
      run: (b: Bestiary) =>
        addTrophy(
          addTrophy(b, "horned-beast", at(270, "2:2")),
          "horned-beast",
          at(220, "3:3"),
        ),
    },
    yields: [
      {
        desc: "倒した回数は 3 回になる",
        run: (b: Bestiary) => expect(b.bosses["horned-beast"]?.kills).toBe(3),
      },
      {
        desc: "最大はいちばん大きい回、最小はいちばん小さい回になる",
        run: (b: Bestiary) => {
          expect(b.bosses["horned-beast"]?.largest).toEqual(at(270, "2:2"));
          expect(b.bosses["horned-beast"]?.smallest).toEqual(at(220, "3:3"));
        },
      },
    ],
  });

  specIt(spec, "add.twice", {
    given: { desc: "ある冒険を足した図鑑", run: () => ONCE },
    when: {
      desc: "同じ冒険をもう一度足す",
      run: (b: Bestiary) => addTrophy(b, "horned-beast", at(250, "1:1")),
    },
    yields: {
      desc: "回数も記録も変わらない",
      run: (b: Bestiary) => expect(b).toBe(ONCE),
    },
  });

  specIt(spec, "add.same", {
    given: { desc: "身長 250 cm の岩角の獣を倒した図鑑", run: () => ONCE },
    when: {
      desc: "同じ大きさの回を足す",
      run: (b: Bestiary) => addTrophy(b, "horned-beast", at(250, "1:9")),
    },
    yields: {
      desc: "回数は増えるが、最大・最小は先に倒した回のまま",
      run: (b: Bestiary) =>
        expect(b.bosses["horned-beast"]).toEqual({
          kills: 2,
          largest: at(250, "1:1"),
          smallest: at(250, "1:1"),
        }),
    },
  });

  specIt(spec, "parse", {
    when: {
      desc: "保存した図鑑・保存していない図鑑・壊れた JSON・おかしな記録の入った JSON を読む",
      run: () => ({
        saved: parseBestiary(JSON.stringify(ONCE)),
        missing: parseBestiary(null),
        broken: parseBestiary("{"),
        odd: parseBestiary(
          JSON.stringify({
            ...ONCE,
            bosses: { ...ONCE.bosses, "ash-dragon": { kills: -1 } },
          }),
        ),
      }),
    },
    yields: [
      {
        desc: "保存した図鑑はそのまま読める",
        run: ({ saved }) => expect(saved).toEqual(ONCE),
      },
      {
        desc: "保存していないか壊れていれば、作り直す合図（undefined）",
        run: ({ missing, broken }) => {
          expect(missing).toBeUndefined();
          expect(broken).toBeUndefined();
        },
      },
      {
        desc: "形の合わないボスの記録は捨てる",
        run: ({ odd }) => expect(odd?.bosses).toEqual(ONCE.bosses),
      },
    ],
  });
});
