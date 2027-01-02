import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import type { Item, ItemKind, Knowledge } from "#game/types.ts";
import { createRng } from "#shared/rng/index.ts";
import {
  createKnowledge,
  displayName,
  describeItem,
  identify,
} from "./index.ts";
import { spec } from "./spec.ts";

const item = (kind: ItemKind, overrides: Partial<Item> = {}): Item => ({
  id: 1,
  kind,
  count: 1,
  plus: 0,
  ...overrides,
});

const names = (k: Knowledge) =>
  Object.values(k.appearances).map((a) => a?.name);

describe("knowledge", () => {
  specIt(spec, "create", {
    when: {
      desc: "冒険の始めに見た目を割り当てる",
      run: () => [createKnowledge(createRng(1)), createKnowledge(createRng(2))],
    },
    yields: [
      {
        desc: "薬・石板の種類ごとに違う見た目の名前が付く",
        run: ([a]) => {
          const all = names(a as Knowledge);
          expect(all).toHaveLength(17);
          expect(new Set(all).size).toBe(17);
          expect(a?.appearances.bread).toBeUndefined();
        },
      },
      {
        desc: "シードが違えば割り当ても変わる",
        run: ([a, b]) =>
          expect(names(a as Knowledge)).not.toEqual(names(b as Knowledge)),
      },
    ],
  });

  specIt(spec, "name.unknown", {
    given: {
      desc: "まだ分からない薬に名前を付けている",
      run: () => ({
        ...createKnowledge(createRng(1)),
        notes: { "potion-heal": "回復？" },
      }),
    },
    when: {
      desc: "見える名前を求める",
      run: (k) => ({ k, name: displayName(k, item("potion-heal")) }),
    },
    yields: {
      desc: "見た目の名前に付けた名前が添えられる",
      run: ({ k, name }) =>
        expect(name).toBe(`${k.appearances["potion-heal"]?.name}（回復？）`),
    },
  });

  specIt(spec, "name.known", {
    given: {
      desc: "種類が分かった薬と、傷んでいない剣・2 傷んだ剣",
      run: () => identify(createKnowledge(createRng(1)), "potion-heal"),
    },
    when: {
      desc: "見える名前を求める",
      run: (k) => [
        displayName(k, item("potion-heal")),
        displayName(k, item("sword")),
        displayName(k, item("sword", { plus: -2 })),
      ],
    },
    yields: [
      {
        desc: "薬は本当の名前になる",
        run: ([potion]) => expect(potion).toBe("回復の薬"),
      },
      {
        desc: "傷んでいない剣は種類の名前だけ",
        run: ([, sword]) => expect(sword).toBe("剣"),
      },
      {
        desc: "傷んだ剣には下がった分（-2）が付く",
        run: ([, , worn]) => expect(worn).toBe("剣-2"),
      },
    ],
  });

  specIt(spec, "summary", {
    given: {
      desc: "パンと、払っていない矢の束を持っている",
      run: () => ({
        inventory: [
          item("bread", { id: 2 }),
          item("arrow", { id: 3, count: 5, unpaid: 40 }),
        ],
        knowledge: createKnowledge(createRng(1)),
      }),
    },
    when: {
      desc: "持ち物の画面に出す形にまとめる",
      run: (state) =>
        state.inventory.map((i) => describeItem(i, state.knowledge)),
    },
    yields: [
      {
        desc: "パンは「食べる」になる",
        run: ([bread]) =>
          expect(bread).toEqual({
            id: 2,
            name: "パン",
            verb: "食べる",
            nameable: false,
            note: "",
          }),
      },
      {
        desc: "矢は「撃つ」で、名前に未払いの代金を添える",
        run: ([, arrow]) =>
          expect(arrow).toMatchObject({
            verb: "撃つ",
            name: "木の矢 5 本（未払い 40 G）",
          }),
      },
    ],
  });
});
