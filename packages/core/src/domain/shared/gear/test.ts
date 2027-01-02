import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { armed } from "#game/rules/combat/index.ts";
import {
  advance,
  fixture,
  shopFixture,
  testItem,
  withOver,
} from "#game/rules/turn/fixture.ts";
import { step } from "#game/rules/turn/index.ts";
import { newGame } from "#game/rules/turn/start.ts";
import { JOBS } from "#game/shared/job/index.ts";
import type { GameState } from "#game/types.ts";
import {
  attackRight,
  damages,
  equippedKinds,
  lair,
  wearing,
} from "./fixture.ts";
import { spec } from "./spec.ts";

describe("gear", () => {
  specIt(spec, "start.carry", {
    given: {
      desc: "岩角の剣と岩角の盾を持ち込む",
      run: () => ({ weapon: "horn-sword", shield: "horn-shield" }) as const,
    },
    when: {
      desc: "冒険を始める",
      run: (loadout) => ({
        armed: newGame(7, "swordsman", "shallow", loadout),
        bare: newGame(7, "swordsman", "shallow"),
      }),
    },
    yields: [
      {
        desc: "2 つとも持ち物にあり、装備していて、傷んでいない",
        run: ({ armed: s }) => {
          const gear = s.bag.inventory.filter((i) => i.kind !== "bread");
          expect(gear.map((i) => [i.kind, i.plus])).toEqual([
            ["horn-sword", 0],
            ["horn-shield", 0],
          ]);
          expect(s.bag.equipment).toEqual({
            weapon: gear[0]?.id,
            shield: gear[1]?.id,
          });
        },
      },
      {
        desc: "初期装備（剣 2・木の盾 1）の代わりに持つので、攻撃は 2、防御は 3 上がる",
        run: ({ armed: s, bare }) => {
          expect(armed(s).atk - armed(bare).atk).toBe(2);
          expect(armed(s).def - armed(bare).def).toBe(3);
        },
      },
      {
        desc: "持ち込まないときと同じマップで始まる",
        run: ({ armed: s, bare }) => {
          expect(s.floor.map).toEqual(bare.floor.map);
          expect(s.rngState).toBe(bare.rngState);
          expect(s.floor.enemies).toEqual(bare.floor.enemies);
        },
      },
    ],
  });

  specIt(spec, "start.misfit", {
    given: {
      desc: "武器の枠に盾を入れた持ち込み",
      run: () => ({ weapon: "horn-shield" }) as const,
    },
    when: {
      desc: "冒険を始める",
      run: (loadout) => newGame(7, "swordsman", "shallow", loadout),
    },
    yields: {
      desc: "合わない枠の装備は持ち込まず、その枠は初期装備になる",
      run: (s: GameState) =>
        expect(s.bag.inventory.map((i) => i.kind)).toEqual([
          "bread",
          "sword",
          "wood-shield",
        ]),
    },
  });

  specIt(spec, "start.starter", {
    given: { desc: "工房の装備を持ち込まない", run: () => ({}) },
    when: {
      desc: "4 つの職業で冒険を始める",
      run: (loadout) => ({
        jobs: JOBS.map((job) => newGame(7, job, "shallow", loadout)),
        shieldOnly: newGame(7, "mage", "shallow", { shield: "ash-shield" }),
      }),
    },
    yields: [
      {
        desc: "職業ごとの武器と盾を装備している（剣士は剣と木の盾、戦士は斧と木の盾、魔法使いは短剣と木の盾、僧侶は短剣と鉄の盾）",
        run: ({ jobs }) =>
          expect(jobs.map(equippedKinds)).toEqual([
            ["sword", "wood-shield"],
            ["axe", "wood-shield"],
            ["dagger", "wood-shield"],
            ["dagger", "iron-shield"],
          ]),
      },
      {
        desc: "盾だけ持ち込むと、武器は初期装備のまま",
        run: ({ shieldOnly }) =>
          expect(equippedKinds(shieldOnly)).toEqual(["dagger", "ash-shield"]),
      },
    ],
  });

  specIt(spec, "effect.breaker", {
    given: {
      desc: "大技を外して隙のできたボスの隣にいる",
      run: () => lair(["######", "#@B..#", "#....#", "######"], 2),
    },
    when: {
      desc: "岩角の剣と、同じ強さにそろえた斧で 1 回ずつ殴る",
      run: (s: GameState) => ({
        horn: damages(
          step(wearing(s, "horn-sword", "weapon"), attackRight).events,
        ),
        // 斧（強さ 3）は岩角の剣（4）より 1 弱いので、そのぶん地の攻撃力を足してそろえる
        plain: damages(
          step(
            wearing(
              {
                ...s,
                hero: {
                  ...s.hero,
                  player: { ...s.hero.player, atk: s.hero.player.atk + 1 },
                },
              },
              "axe",
              "weapon",
            ),
            attackRight,
          ).events,
        ),
      }),
    },
    yields: {
      desc: "岩角の剣は 1.5 倍の痛手を与える",
      run: ({ horn, plain }) =>
        expect(horn[0]).toBe(Math.round((plain[0] ?? 0) * 1.5)),
    },
  });

  specIt(spec, "effect.fire", {
    given: {
      desc: "灰竜の剣を装備して、体力の多い敵の隣にいる",
      run: () =>
        wearing(
          fixture(["#####", "#@o.#", "#####"], { enemyHp: 99 }),
          "ash-sword",
          "weapon",
        ),
    },
    when: { desc: "敵を殴る", run: (s: GameState) => step(s, attackRight) },
    yields: [
      {
        desc: "殴った痛手のあとに、炎で 2 の痛手が続く",
        run: ({ events }) => {
          const hits = events.filter(
            (e) => e.type === "damage" && e.target === 1,
          );
          expect(hits).toHaveLength(2);
          expect(damages(hits)[1]).toBe(2);
        },
      },
      {
        desc: "炎のことをログに出す",
        run: ({ state }) => expect(state.log).toContain("炎が燃え移った！"),
      },
    ],
  });

  specIt(spec, "shop.refuse", {
    given: {
      desc: "店の風呂敷の上で、工房の剣を持っている",
      run: () =>
        withOver(shopFixture(0, { floor: { items: [] } }), {
          bag: {
            inventory: [testItem("horn-sword", { id: 50 })],
          },
        }),
    },
    when: {
      desc: "工房の剣を置く",
      run: (s: GameState) => advance(s, { type: "drop", item: 50 }),
    },
    yields: {
      desc: "売り物にならず、店主は買い取らない",
      run: (s) => {
        expect(s.floor.items[0]?.selling).toBeUndefined();
        expect(s.log.at(-1)).toContain("店主は工房の品を買い取らない。");
      },
    },
  });

  specIt(spec, "effect.slow", {
    given: {
      desc: "体力の多い敵の隣にいる冒険を、シードを変えて 200 回",
      run: () =>
        Array.from({ length: 200 }, (_, i) => ({
          ...fixture(["#####", "#@o.#", "#####"], { enemyHp: 99 }),
          seed: i + 1,
        })),
    },
    when: {
      desc: "苔の剣と、ふつうの剣で 1 回ずつ殴る",
      run: (states: GameState[]) => {
        const slowed = (kind: "moss-sword" | "sword") =>
          states.filter((s) => {
            const next = step(wearing(s, kind, "weapon"), attackRight).state;
            return next.floor.enemies[0]?.conditions?.slow !== undefined;
          }).length;
        return { moss: slowed("moss-sword"), plain: slowed("sword") };
      },
    },
    yields: [
      {
        desc: "苔の剣はおよそ 4 回に 1 回、相手を鈍足にする",
        run: ({ moss }) => {
          expect(moss).toBeGreaterThan(30);
          expect(moss).toBeLessThan(70);
        },
      },
      {
        desc: "ふつうの剣では鈍足にならない",
        run: ({ plain }) => expect(plain).toBe(0),
      },
    ],
  });

  specIt(spec, "effect.afflicted", {
    given: {
      desc: "霜狼の剣を装備して、体力の多い敵の隣にいる",
      run: () =>
        wearing(
          fixture(["#####", "#@o.#", "#####"], { enemyHp: 99 }),
          "frost-sword",
          "weapon",
        ),
    },
    when: {
      desc: "ふつうの敵と、鈍足にした同じ敵を 1 回ずつ殴る",
      run: (s: GameState) => ({
        plain: damages(step(s, attackRight).events),
        slowed: damages(
          step(
            {
              ...s,
              floor: {
                ...s.floor,
                enemies: s.floor.enemies.map((e) => ({
                  ...e,
                  conditions: { slow: 5 },
                })),
              },
            },
            attackRight,
          ).events,
        ),
      }),
    },
    yields: {
      desc: "鈍足の敵には 1.5 倍の痛手を与える",
      run: ({ plain, slowed }) =>
        expect(slowed[0]).toBe(Math.round((plain[0] ?? 0) * 1.5)),
    },
  });
});
