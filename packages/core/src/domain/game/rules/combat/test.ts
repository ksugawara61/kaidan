import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import type { GameState } from "#game/types.ts";
import { fixture, withOver } from "../turn/fixture.ts";
import { type StepResult, step } from "../turn/index.ts";
import { spec } from "./spec.ts";

const wait = { type: "wait" } as const;
const attackRight = { type: "attack", dir: "right" } as const;

describe("combat", () => {
  specIt(spec, "events.attack", {
    given: {
      desc: "隣に体力の多い敵がいる",
      run: () => fixture(["#####", "#@r.#", "#####"], { enemyHp: 50 }),
    },
    when: {
      desc: "敵の方向を攻撃する",
      run: (s) => ({ s, ...step(s, attackRight) }),
    },
    yields: [
      {
        desc: "プレイヤーが敵を攻撃したことが、起きたことに並ぶ",
        run: ({ events }) =>
          expect(events[0]).toEqual({
            type: "attack",
            attacker: 0,
            from: { x: 1, y: 1 },
            to: { x: 2, y: 1 },
            target: 1,
          }),
      },
      {
        desc: "敵の体力が減った分が、起きたことに並ぶ",
        run: ({ s, state, events }) => {
          const hurt =
            (s.floor.enemies[0]?.hp ?? 0) - (state.floor.enemies[0]?.hp ?? 0);
          expect(events).toContainEqual({
            type: "damage",
            target: 1,
            pos: { x: 2, y: 1 },
            amount: hurt,
          });
        },
      },
      {
        desc: "次の状態には起きたことを持ち越さない",
        run: ({ state }) => expect(state.events).toEqual([]),
      },
    ],
  });

  specIt(spec, "events.defeat", {
    given: {
      desc: "隣に体力の少ない敵がいる",
      run: () => fixture(["#####", "#@r.#", "#####"], { enemyHp: 1 }),
    },
    when: { desc: "敵を倒す", run: (s) => step(s, attackRight).events },
    yields: {
      desc: "敵が倒れたことが、その敵の種類と位置つきで並ぶ",
      run: (events) =>
        expect(events).toContainEqual({
          type: "defeat",
          target: 1,
          kind: "rat",
          pos: { x: 2, y: 1 },
        }),
    },
  });

  specIt(spec, "events.swing", {
    given: {
      desc: "向いている方向に敵がいない",
      run: () => fixture(["#####", "#@..#", "#####"]),
    },
    when: { desc: "攻撃する", run: (s) => step(s, attackRight).events },
    yields: {
      desc: "相手のいない攻撃（空を切った）が並ぶ",
      run: (events) =>
        expect(events).toEqual([
          {
            type: "attack",
            attacker: 0,
            from: { x: 1, y: 1 },
            to: { x: 2, y: 1 },
          },
          // 敵の手番に入る前の区切り
          { type: "pause", state: expect.anything() },
        ]),
    },
  });

  specIt(spec, "events.greet", {
    given: {
      desc: "隣に怒っていない店主がいる",
      run: (): GameState =>
        withOver(fixture(["#####", "#@o.#", "#####"]), {
          floor: {
            shop: {
              room: 0,
              keeper: 1,
              angry: false,
              mat: { x: 1, y: 1, w: 1, h: 1 },
            },
          },
        }),
    },
    when: { desc: "店主の方向を攻撃する", run: (s) => step(s, attackRight) },
    yields: {
      desc: "攻撃は並ばない（話しかけただけで、空を切ってもいない）",
      run: ({ state, events }: StepResult) => {
        expect(state.log.at(-1)).toContain("「");
        expect(events.filter((e) => e.type === "attack")).toEqual([]);
      },
    },
  });

  specIt(spec, "events.enemy", {
    given: {
      desc: "隣に起きている敵がいる",
      run: () => fixture(["#####", "#@o.#", "#####"]),
    },
    when: { desc: "その場で待つ", run: (s) => step(s, wait) },
    yields: [
      {
        desc: "敵がプレイヤーを攻撃したことが並ぶ",
        run: ({ events }) =>
          expect(events).toContainEqual({
            type: "attack",
            attacker: 1,
            from: { x: 2, y: 1 },
            to: { x: 1, y: 1 },
            target: 0,
          }),
      },
      {
        desc: "プレイヤーの体力が減った分が並ぶ",
        run: ({ state, events }) =>
          expect(events).toContainEqual({
            type: "damage",
            target: 0,
            pos: { x: 1, y: 1 },
            amount: 20 - state.hero.player.hp,
          }),
      },
    ],
  });

  specIt(spec, "events.pause", {
    given: {
      desc: "隣に体力の多い敵が 2 体いる",
      run: () =>
        fixture(["#####", "#@r.#", "#o..#", "#####"], {
          enemyHp: 50,
          playerHp: 999,
        }),
    },
    when: { desc: "片方を攻撃する", run: (s) => step(s, attackRight).events },
    yields: [
      {
        desc: "プレイヤーの攻撃と敵の攻撃のあいだに区切りが入り、その盤面ではまだ敵の攻撃を受けていない",
        run: (events) => {
          expect(events.map((e) => e.type)).toEqual(
            Array.from({ length: 3 }).flatMap(() => [
              "attack",
              "damage",
              "pause",
            ]),
          );
          const first = events[2];
          expect(first?.type === "pause" && first.state.hero.player.hp).toBe(
            999,
          );
        },
      },
      {
        desc: "敵が 1 体攻撃し終えるたびに区切りが入り、その盤面の体力は 1 体ずつ減っていく",
        run: (events) => {
          const hps = events.flatMap((e) =>
            e.type === "pause" ? [e.state.hero.player.hp] : [],
          );
          expect(hps[0]).toBeGreaterThan(hps[1] ?? 0);
          expect(hps[1]).toBeGreaterThan(hps[2] ?? 0);
          expect(
            events.every((e) => e.type !== "pause" || !e.state.events.length),
          ).toBe(true);
        },
      },
    ],
  });

  specIt(spec, "events.asleep", {
    given: {
      desc: "隣の敵が眠っていて、この手で体力が自然に回復する",
      run: (): GameState => {
        const s = fixture(["#####", "#@o.#", "#####"], { playerHp: 10 });
        return {
          ...s,
          // 10 ターンごとに 1 回復する。次の手が 10 ターン目
          turn: 9,
          floor: {
            ...s.floor,
            enemies: s.floor.enemies.map((e) => ({
              ...e,
              conditions: { sleep: 5 },
            })),
          },
        };
      },
    },
    when: { desc: "その場で待つ", run: (s) => step(s, wait) },
    yields: {
      desc: "起きたことは何もない（眠っている敵は殴らず、回復は被弾に数えない）",
      run: ({ state, events }) => {
        expect(state.hero.player.hp).toBe(11);
        expect(events).toEqual([]);
      },
    },
  });

  specIt(spec, "materials.gather", {
    given: {
      desc: "隣に体力の少ないネズミがいて、そのネズミが素材を落とすシード",
      // シード 2 の id 1 は素材が落ちる（domain/enemy の drop.rare）
      run: (): GameState => ({
        ...fixture(["#####", "#@r.#", "#####"], { enemyHp: 1 }),
        seed: 2,
      }),
    },
    when: { desc: "ネズミを倒す", run: (s) => step(s, attackRight).state },
    yields: [
      {
        desc: "獣の骨を 1 つ集め、持ち物は増えない",
        run: (s) => {
          expect(s.bag.materials).toEqual({ bone: 1 });
          expect(s.bag.inventory).toEqual([]);
        },
      },
      {
        desc: "手に入れたことをログに出す",
        run: (s) => expect(s.log).toContain("獣の骨 ×1を手に入れた。"),
      },
    ],
  });

  specIt(spec, "materials.boss", {
    given: {
      desc: "隣に体力の少ない岩角の獣がいる最下階",
      run: (): GameState => ({
        ...fixture(["######", "#@B..#", "#....#", "######"], { enemyHp: 1 }),
        dungeon: "shallow",
        depth: 5,
      }),
    },
    when: {
      desc: "岩角の獣を倒す",
      run: (s: GameState) => step(s, attackRight).state,
    },
    yields: {
      desc: "岩角 2 つと獣の毛皮 2 つを必ず集める",
      run: (s: GameState) =>
        expect(s.bag.materials).toEqual({ "rock-horn": 2, "beast-hide": 2 }),
    },
  });
});
