import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import type { GameState } from "../../domain/state/types.ts";
import { fixture, testItem, advance } from "../../rules/turn/fixture.ts";
import { spec } from "./spec.ts";

const right = { type: "move", dir: "right" } as const;
const hit = { type: "attack", dir: "right" } as const;
const use = (item: number) => ({ type: "use", item }) as const;

describe("item", () => {
  specIt(spec, "pickup.walk", {
    given: {
      desc: "隣の床に道具が落ちている",
      run: () => fixture(["#####", "#@!.#", "#####"]),
    },
    when: { desc: "その床へ歩く", run: (s) => advance(s, right) },
    yields: [
      {
        desc: "道具が持ち物に入る",
        run: (next) => {
          expect(next.bag.inventory.map((i) => i.kind)).toEqual(["bread"]);
          expect(next.floor.items).toEqual([]);
        },
      },
      {
        desc: "拾ったことがログに出る",
        run: (next) => expect(next.log).toContain("パンを拾った。"),
      },
    ],
  });

  specIt(spec, "pickup.full", {
    given: {
      desc: "持ち物がいっぱいで、隣の床に道具が落ちている",
      run: () =>
        fixture(["#####", "#@!.#", "#####"], {
          inventory: Array.from({ length: 20 }, (_, i) =>
            testItem("dagger", { id: i }),
          ),
        }),
    },
    when: { desc: "その床へ歩く", run: (s) => advance(s, right) },
    yields: {
      desc: "拾わずに乗るだけになる",
      run: (next: GameState) => {
        expect(next.floor.items).toHaveLength(1);
        expect(next.bag.inventory).toHaveLength(20);
      },
    },
  });

  specIt(spec, "pickup.arrows", {
    given: {
      desc: "矢の束を持っていて、隣の床に矢の束が落ちている",
      run: () => {
        const s = fixture(["#####", "#@..#", "#####"], {
          inventory: [testItem("arrow", { id: 1, count: 3 })],
        });
        return {
          ...s,
          floor: {
            ...s.floor,
            items: [
              { pos: { x: 2, y: 1 }, item: testItem("arrow", { count: 5 }) },
            ],
          },
        };
      },
    },
    when: { desc: "その床へ歩く", run: (s) => advance(s, right) },
    yields: {
      desc: "持っている束に本数がまとまる",
      run: (next: GameState) =>
        expect(next.bag.inventory).toEqual([
          testItem("arrow", { id: 1, count: 8 }),
        ]),
    },
  });

  specIt(spec, "use.food", {
    given: {
      desc: "お腹が減っていて、パンを持っている",
      run: () =>
        fixture(["###", "#@#", "###"], {
          fullness: 30,
          inventory: [testItem("bread")],
        }),
    },
    when: { desc: "パンを使う", run: (s) => advance(s, use(100)) },
    yields: [
      {
        desc: "満腹度が戻る",
        run: (next) => expect(next.hero.fullness).toBe(80),
      },
      {
        desc: "パンがなくなる",
        run: (next) => expect(next.bag.inventory).toEqual([]),
      },
      { desc: "ターンが進む", run: (next) => expect(next.turn).toBe(1) },
    ],
  });

  specIt(spec, "use.potion", {
    given: {
      desc: "体力が減っていて、回復の薬と命の薬を持っている",
      run: () =>
        fixture(["###", "#@#", "###"], {
          playerHp: 5,
          inventory: [
            testItem("potion-heal", { id: 1 }),
            testItem("potion-life", { id: 2 }),
          ],
        }),
    },
    when: {
      desc: "順に飲む",
      run: (s) =>
        [advance(s, use(1)), advance(advance(s, use(1)), use(2))] as const,
    },
    yields: [
      {
        desc: "体力が戻る",
        run: ([healed]) => expect(healed.hero.player.hp).toBe(20),
      },
      {
        desc: "命の薬で最大の体力も伸びる",
        run: ([, both]) =>
          expect(both.hero.player).toMatchObject({ hp: 25, maxHp: 25 }),
      },
    ],
  });

  specIt(spec, "use.blast", {
    given: {
      desc: "見えている所に敵が 2 体いて、雷の石板を持っている",
      run: () =>
        fixture(["#######", "#@..r.#", "#...r.#", "#######"], {
          enemyHp: 30,
          inventory: [testItem("tablet-blast")],
        }),
    },
    when: { desc: "雷の石板を読む", run: (s) => advance(s, use(100)) },
    yields: {
      desc: "見えている敵がみなダメージを受ける",
      run: (next: GameState) =>
        expect(next.floor.enemies.map((e) => e.hp)).toEqual([20, 20]),
    },
  });

  specIt(spec, "use.map", {
    given: {
      desc: "階のほとんどを見ていない",
      run: () => {
        const s = fixture(["#####", "#@#.#", "#####"], {
          inventory: [testItem("tablet-map")],
        });
        return {
          ...s,
          floor: { ...s.floor, explored: s.floor.explored.map(() => false) },
        };
      },
    },
    when: { desc: "地図の石板を読む", run: (s) => advance(s, use(100)) },
    yields: {
      desc: "階全体を見たことになる",
      run: (next: GameState) =>
        expect(next.floor.explored.every(Boolean)).toBe(true),
    },
  });

  specIt(spec, "equip.weapon", {
    given: {
      desc: "岩角の剣を持ち、隣に敵がいる",
      run: () =>
        fixture(["#####", "#@o.#", "#####"], {
          enemyHp: 50,
          inventory: [testItem("horn-sword")],
        }),
    },
    when: {
      desc: "岩角の剣を装備してから殴る",
      run: (s) =>
        [advance(s, hit), advance(advance(s, use(100)), hit)] as const,
    },
    yields: [
      {
        desc: "装備したことがログに出る",
        run: ([, armed]) => expect(armed.log).toContain("岩角の剣を装備した。"),
      },
      {
        desc: "素手より大きなダメージを与える",
        // 素手は攻撃 4 − 防御 2 ± 1、岩角の剣は 4 + 4 − 2 ± 1
        run: ([bare, armed]) => {
          expect(50 - (bare.floor.enemies[0]?.hp ?? 0)).toBeLessThanOrEqual(3);
          expect(50 - (armed.floor.enemies[0]?.hp ?? 0)).toBeGreaterThanOrEqual(
            5,
          );
        },
      },
    ],
  });

  specIt(spec, "equip.toggle", {
    given: {
      desc: "盾を装備している",
      run: () =>
        fixture(["###", "#@#", "###"], {
          inventory: [testItem("wood-shield")],
          equipment: { shield: 100 },
        }),
    },
    when: { desc: "その盾を使う", run: (s) => advance(s, use(100)) },
    yields: {
      desc: "盾を外す",
      run: (next: GameState) =>
        expect(next.bag.equipment.shield).toBeUndefined(),
    },
  });

  specIt(spec, "drop.floor", {
    given: {
      desc: "装備している盾がある",
      run: () =>
        fixture(["###", "#@#", "###"], {
          inventory: [testItem("wood-shield")],
          equipment: { shield: 100 },
        }),
    },
    when: {
      desc: "盾を足元に置く",
      run: (s) => advance(s, { type: "drop", item: 100 }),
    },
    yields: [
      {
        desc: "盾が床に落ちる",
        run: (next) =>
          expect(next.floor.items.map((f) => f.item.kind)).toEqual([
            "wood-shield",
          ]),
      },
      {
        desc: "装備も外れる",
        run: (next) => expect(next.bag.equipment.shield).toBeUndefined(),
      },
    ],
  });

  specIt(spec, "drop.occupied", {
    given: {
      desc: "足元にもう道具が落ちている",
      run: () => {
        const s = fixture(["###", "#@#", "###"], {
          inventory: [testItem("dagger", { id: 1 })],
        });
        return {
          ...s,
          floor: {
            ...s.floor,
            items: [{ pos: s.hero.player.pos, item: testItem("bread") }],
          },
        };
      },
    },
    when: {
      desc: "持ち物を置く",
      run: (s) => advance(s, { type: "drop", item: 1 }),
    },
    yields: {
      desc: "置けず、ターンも進まない",
      run: (next, s) => expect(next).toBe(s),
    },
  });
});
