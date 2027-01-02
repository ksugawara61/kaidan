import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import type { Item } from "#game/types.ts";
import { fixture, testItem, testKnowledge } from "../turn/fixture.ts";
import { summarizeArrows, summarizeStaffs } from "./index.ts";
import { spec } from "./spec.ts";

describe("shortcut", () => {
  specIt(spec, "arrows", {
    given: {
      desc: "木の矢 7 本の束を持っている（もう 1 束は店で拾って払っていない場合も）",
      run: () =>
        fixture(["###", "#@#", "###"], {
          inventory: [{ ...testItem("arrow"), count: 7 }],
        }),
    },
    when: { desc: "矢の種類ごとの残りをまとめる", run: (s) => s },
    yields: [
      {
        desc: "矢の種類ごとに名前・本数・撃つときの持ち物が分かり、撃てる",
        run: (s) =>
          expect(summarizeArrows(s)).toEqual([
            {
              kind: "arrow",
              name: "木の矢",
              count: 7,
              item: 100,
              usable: true,
            },
          ]),
      },
      {
        desc: "払っていない束は撃てない",
        run: (s) => {
          const unpaid = { ...testItem("arrow"), count: 7, unpaid: 21 };
          const [arrow] = summarizeArrows({
            ...s,
            bag: { ...s.bag, inventory: [unpaid] },
          });
          expect(arrow?.usable).toBe(false);
        },
      },
      {
        desc: "持っていなければ 0 本で、撃てない",
        run: (s) =>
          expect(
            summarizeArrows({ ...s, bag: { ...s.bag, inventory: [] } }),
          ).toEqual([
            {
              kind: "arrow",
              name: "木の矢",
              count: 0,
              item: undefined,
              usable: false,
            },
          ]),
      },
    ],
  });

  specIt(spec, "staffs.known", {
    given: {
      desc: "種類の分かった眠りの杖を 2 本（残り 0 回と 3 回）と、分かった鈍足の杖を払わずに持っている",
      run: () =>
        fixture(["###", "#@#", "###"], {
          inventory: [
            testItem("staff-sleep", { id: 1, count: 0 }),
            testItem("staff-slow", { id: 2, count: 4, unpaid: 120 }),
            testItem("staff-sleep", { id: 3, count: 3 }),
          ],
        }),
    },
    when: { desc: "杖の見た目ごとの残りをまとめる", run: (s) => s },
    yields: [
      {
        desc: "眠りの杖は 1 行にまとまり、種類の名前・2 本・残り 3 回で、回数の残っている杖を振る",
        run: (s) =>
          expect(summarizeStaffs(s)[0]).toMatchObject({
            name: "眠りの杖",
            known: true,
            held: 2,
            charges: 3,
            item: 3,
            usable: true,
          }),
      },
      {
        desc: "払っていない鈍足の杖は振れない",
        run: (s) =>
          expect(summarizeStaffs(s)[1]).toMatchObject({
            name: "鈍足の杖",
            held: 1,
            item: 2,
            usable: false,
          }),
      },
      {
        desc: "2 本とも使い切ると振れない",
        run: (s) => {
          const inventory = s.bag.inventory.map((i) => ({ ...i, count: 0 }));
          const [sleep] = summarizeStaffs({
            ...s,
            bag: { ...s.bag, inventory },
          });
          expect(sleep).toMatchObject({ charges: 0, usable: false });
        },
      },
    ],
  });

  specIt(spec, "staffs.unknown", {
    given: {
      desc: "種類の分からない杖（名前を付けている）を、眠りの杖より後に拾って 2 本持っている",
      run: () => {
        const knowledge = testKnowledge(false);
        return fixture(["###", "#@#", "###"], {
          inventory: [
            testItem("staff-sleep", { id: 1, count: 4 }),
            testItem("staff-bolt", { id: 2, count: 0 }),
            testItem("staff-bolt", { id: 3, count: 5 }),
          ],
          knowledge: {
            ...knowledge,
            identified: ["staff-sleep"],
            notes: { "staff-bolt": "たぶん雷" },
          },
        });
      },
    },
    when: { desc: "杖の見た目ごとの残りをまとめる", run: (s) => s },
    yields: [
      {
        desc: "名前は見た目の名前と付けた名前で、残りの回数は出さず、振れる",
        run: (s) => {
          const look = s.knowledge.appearances["staff-bolt"];
          expect(summarizeStaffs(s)[1]).toMatchObject({
            appearance: look?.name,
            look: look?.look,
            name: `${look?.name}（たぶん雷）`,
            known: false,
            held: 2,
            charges: undefined,
            usable: true,
          });
        },
      },
      {
        desc: "種類の順でなく、持ち物に出てくる順に並び、持っていない杖は並ばない",
        run: (s) => {
          const [first, ...others] = s.bag.inventory;
          const reversed = [...others, first].filter((i) => i !== undefined);
          const names = (inventory: readonly Item[]) =>
            summarizeStaffs({ ...s, bag: { ...s.bag, inventory } }).map(
              (r) => r.name,
            );
          expect(names(s.bag.inventory)).toEqual([
            "眠りの杖",
            expect.stringContaining("たぶん雷"),
          ]);
          expect(names(reversed)).toEqual([
            expect.stringContaining("たぶん雷"),
            "眠りの杖",
          ]);
        },
      },
      {
        desc: "回数で選ばず、持ち物で先の杖を振る（空かどうかが選び方から分からない）",
        run: (s) => expect(summarizeStaffs(s)[1]?.item).toBe(2),
      },
    ],
  });
});
