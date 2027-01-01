import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { chooseAction } from "./bot.ts";
import { fixture, item } from "./fixture.ts";
import { spec } from "./spec.ts";

const RIGHT = { facing: "right" } as const;

describe("bot", () => {
  specIt(spec, "attack", {
    given: {
      desc: "斜め隣に敵がいる",
      run: () => fixture(["#####", "#@..#", "#.r.#", "#####"]),
    },
    when: { desc: "ボットが手を選ぶ", run: (s) => chooseAction(s) },
    yields: {
      desc: "敵の方向を殴る",
      run: (action) =>
        expect(action).toEqual({ type: "attack", dir: "down-right" }),
    },
  });

  specIt(spec, "checkout", {
    given: {
      desc: "風呂敷の外へ歩こうとして、店主が買い取り値を言っている",
      run: () => fixture(["###", "#@#", "###"], { prompt: { dir: "up" } }),
    },
    when: { desc: "ボットが手を選ぶ", run: (s) => chooseAction(s) },
    yields: {
      desc: "払う（売る）と答える",
      run: (action) =>
        expect(action).toEqual({ type: "answer", choice: "pay" }),
    },
  });

  specIt(spec, "descend", {
    given: {
      desc: "階段の上にいる",
      run: () => fixture(["####", "#=.#", "####"]),
    },
    when: { desc: "ボットが手を選ぶ", run: (s) => chooseAction(s) },
    yields: {
      desc: "階段を降りる",
      run: (action) => expect(action).toEqual({ type: "descend" }),
    },
  });

  specIt(spec, "dodge", {
    given: {
      desc: "ボスの大技が来る赤い床の上にいる",
      run: () => fixture(["#####", "#!*!#", "#...#", "#####"]),
    },
    when: { desc: "ボットが手を選ぶ", run: (s) => chooseAction(s) },
    yields: {
      desc: "赤くない床へ歩く",
      run: (action) => expect(action).toEqual({ type: "move", dir: "down" }),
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

  specIt(spec, "item.heal", {
    given: {
      desc: "体力が減っていて、回復の薬を持っている",
      run: () => {
        const s = fixture(["####", "#@.#", "####"], {
          bag: { inventory: [item(1, "potion-heal")] },
        });
        return {
          ...s,
          hero: { ...s.hero, player: { ...s.hero.player, hp: 3 } },
        };
      },
    },
    when: { desc: "ボットが手を選ぶ", run: (s) => chooseAction(s) },
    yields: {
      desc: "回復の薬を飲む",
      run: (action) => expect(action).toEqual({ type: "use", item: 1 }),
    },
  });

  specIt(spec, "item.gear", {
    given: {
      desc: "短剣を装備していて、岩角の剣も持っている",
      run: () =>
        fixture(["####", "#@.#", "####"], {
          bag: {
            inventory: [item(1, "dagger"), item(2, "horn-sword")],
            equipment: { weapon: 1 },
          },
        }),
    },
    when: { desc: "ボットが手を選ぶ", run: (s) => chooseAction(s) },
    yields: {
      desc: "強い岩角の剣に持ち替える",
      run: (action) => expect(action).toEqual({ type: "use", item: 2 }),
    },
  });

  specIt(spec, "item.sharpen", {
    given: {
      desc: "傷んだ剣を装備し、砥石を持っている",
      run: () => ({
        bag: {
          inventory: [item(1, "sword", -1), item(2, "whetstone")],
          equipment: { weapon: 1 },
        },
      }),
    },
    when: {
      desc: "敵が見えないときと見えるときにボットが手を選ぶ",
      run: (kit) => [
        chooseAction(fixture(["#####", "#@..#", "#####"], kit)),
        chooseAction(fixture(["#######", "#@...r#", "#######"], kit)),
      ],
    },
    yields: [
      {
        desc: "見えなければ砥石で研ぐ",
        run: ([calm]) => expect(calm).toEqual({ type: "use", item: 2 }),
      },
      {
        desc: "見えれば研がない",
        run: ([, near]) => expect(near).not.toEqual({ type: "use", item: 2 }),
      },
    ],
  });

  specIt(spec, "item.try", {
    given: {
      desc: "まだ分からない薬を持ち、敵が見えない階段の上にいる",
      run: () => {
        const s = fixture(["####", "#=.#", "####"], {
          bag: { inventory: [item(1, "potion-heal")] },
        });
        return { ...s, knowledge: { ...s.knowledge, identified: [] } };
      },
    },
    when: { desc: "ボットが手を選ぶ", run: (s) => chooseAction(s) },
    yields: {
      desc: "薬を試しに飲む",
      run: (action) => expect(action).toEqual({ type: "use", item: 1 }),
    },
  });

  specIt(spec, "item.shoot", {
    given: {
      desc: "矢を持ち、離れた一直線上に敵がいる",
      run: () =>
        fixture(["#######", "#@...r#", "#######"], {
          bag: { inventory: [item(1, "arrow")] },
        }),
    },
    when: {
      desc: "向きが違うときと合っているときにボットが手を選ぶ",
      run: (s) =>
        [
          chooseAction({ ...s, hero: { ...s.hero, facing: "down" } }),
          chooseAction({ ...s, hero: { ...s.hero, facing: "right" } }),
        ] as const,
    },
    yields: [
      {
        desc: "まず敵の方へ向き直る",
        run: ([face]) => expect(face).toEqual({ type: "face", dir: "right" }),
      },
      {
        desc: "向いていれば矢を撃つ",
        run: ([, shoot]) => expect(shoot).toEqual({ type: "use", item: 1 }),
      },
    ],
  });

  specIt(spec, "pick-up", {
    given: {
      desc: "まだ見ていない所があり、見えている床に道具が落ちている",
      run: () => {
        const s = fixture(["#######", "#.@...#", "#######"]);
        return {
          ...s,
          explored: s.explored.map((_, i) => i % 7 !== 5),
          items: [{ pos: { x: 1, y: 1 }, item: item(1, "bread") }],
        };
      },
    },
    when: {
      desc: "お腹に余裕があるときにボットが手を選ぶ",
      run: (s) => chooseAction(s),
    },
    yields: {
      desc: "道具を拾いに行く",
      run: (action) => expect(action).toEqual({ type: "move", dir: "left" }),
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

  specIt(spec, "skill.fireball", {
    given: {
      desc: "満腹度に余裕のある魔法使いで、離れた一直線上に敵がいる",
      run: () =>
        fixture(["#######", "#@...r#", "#######"], {
          job: "mage",
          hero: { fullness: 80 },
        }),
    },
    when: {
      desc: "向きが違うときと合っているときにボットが手を選ぶ",
      run: (s) => ({
        down: chooseAction({ ...s, hero: { ...s.hero, facing: "down" } }),
        right: chooseAction({ ...s, hero: { ...s.hero, facing: "right" } }),
      }),
    },
    yields: [
      {
        desc: "まず敵の方へ向き直る",
        run: ({ down }) => expect(down).toEqual({ type: "face", dir: "right" }),
      },
      {
        desc: "向いていれば火の玉を唱える",
        run: ({ right }) =>
          expect(right).toEqual({ type: "skill", skill: "fireball" }),
      },
    ],
  });

  specIt(spec, "skill.pray", {
    given: {
      desc: "体力が半分を切った僧侶",
      run: () => {
        const s = fixture(["#####", "#@..#", "#####"], { job: "priest" });
        return {
          ...s,
          hero: { ...s.hero, player: { ...s.hero.player, hp: 5, maxHp: 20 } },
        };
      },
    },
    when: {
      desc: "満腹度に余裕があるときとないときにボットが手を選ぶ",
      run: (s) => ({
        full: chooseAction({ ...s, hero: { ...s.hero, fullness: 80 } }),
        hungry: chooseAction({ ...s, hero: { ...s.hero, fullness: 12 } }),
      }),
    },
    yields: [
      {
        desc: "余裕があれば祈る",
        run: ({ full }) =>
          expect(full).toEqual({ type: "skill", skill: "pray" }),
      },
      {
        desc: "なければ祈らない",
        run: ({ hungry }) =>
          expect(hungry).not.toEqual({ type: "skill", skill: "pray" }),
      },
    ],
  });

  specIt(spec, "skill.smash", {
    given: {
      desc: "体力の減っていない戦士で、隣に敵がいる",
      run: () =>
        fixture(["#####", "#@r.#", "#####"], { job: "warrior", hero: RIGHT }),
    },
    when: {
      desc: "体力に余裕があるときとないときにボットが手を選ぶ",
      run: (s) => ({
        full: chooseAction(s),
        hurt: chooseAction({
          ...s,
          hero: {
            ...s.hero,
            player: { ...s.hero.player, hp: s.hero.player.maxHp - 3 },
          },
        }),
      }),
    },
    yields: [
      {
        desc: "余裕があれば渾身の一撃",
        run: ({ full }) =>
          expect(full).toEqual({ type: "skill", skill: "smash" }),
      },
      {
        desc: "なければふつうに殴る",
        run: ({ hurt }) =>
          expect(hurt).toEqual({ type: "attack", dir: "right" }),
      },
    ],
  });
});
