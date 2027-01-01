import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { summarizeBoss } from "../../../../../../rules/boss/index.ts";
import { bossTurn } from "../../../../../../rules/fight/index.ts";
import { fixture } from "../../../../../../rules/turn/fixture.ts";
import { step } from "../../../../../../rules/turn/index.ts";
import type { Rng } from "../../../../../shared/rng/index.ts";
import type { GameState } from "../../../../types.ts";
import type { Enemy } from "../enemy/types.ts";
import { freshBoss } from "./index.ts";
import { BOSS_PARTS, movePower, wearPart } from "./parts.ts";
import { spec } from "./spec.ts";
import type { BossState } from "./types.ts";

/** いつも小さいほうを返す乱数（大技はいつも出す） */
const LOW: Rng = {
  next: () => 0,
  int: (min) => min,
  pick: (xs) => xs[0] as never,
  state: () => 1,
};

/** 岩角の洞（dragon なら灰の深淵）の最下階で、ボス（"B"）が fight の状態 */
const lair = (
  rows: readonly string[],
  fight: Partial<BossState>,
  dragon = false,
): GameState => {
  const base = fixture(rows, { playerHp: 200 });
  return {
    ...base,
    hero: { ...base.hero, player: { ...base.hero.player, maxHp: 200 } },
    dungeon: dragon ? "deep" : "shallow",
    depth: dragon ? 25 : 5,
    floor: {
      ...base.floor,
      boss: { ...freshBoss(), ...fight },
      enemies: base.floor.enemies.map((e) =>
        dragon ? { ...e, kind: "ash-dragon", hp: 680, maxHp: 680 } : e,
      ),
    },
  };
};

const bossOf = (s: GameState): Enemy => {
  const found = s.floor.enemies[0];
  if (!found) throw new Error("ボスがいない");
  return found;
};

const NEXT_TO = ["######", "#@B..#", "#....#", "######"];
const ROW = [
  "##############",
  "#............#",
  "#.@.......B..#",
  "#............#",
  "#............#",
  "##############",
];

/** 突進の構えから放つまで、ボスに 2 回動かして受けた痛手 */
const chargeTaken = (state: GameState): number => {
  const ctx = { rng: LOW, armor: 0 };
  const warned = bossTurn(state, ctx, bossOf(state)).state;
  const hit = bossTurn(warned, ctx, bossOf(warned)).state;
  return state.hero.player.hp - hit.hero.player.hp;
};

const attackRight = { type: "attack", dir: "right" } as const;
const opened = (move: "charge" | "sweep", wear: number) =>
  ({ stunned: 2, exposed: move, wear }) as const;

describe("boss.part", () => {
  specIt(spec, "wear", {
    given: { desc: "岩角の獣の戦いの状態", run: freshBoss },
    when: {
      desc: "突進を外した隙・隙のないとき・ほかの大技の隙に、それぞれ 5 の痛手を与える",
      run: (f: BossState) => ({
        open: wearPart({ ...f, ...opened("charge", 0) }, "horned-beast", 5),
        closed: wearPart(f, "horned-beast", 5),
        other: wearPart({ ...f, ...opened("sweep", 0) }, "horned-beast", 5),
      }),
    },
    yields: [
      {
        desc: "突進を外した隙のときだけ角が傷む",
        run: ({ open }) => expect(open.fight.wear).toBe(5),
      },
      {
        desc: "隙がないとき・ほかの大技の隙では傷まない",
        run: ({ closed, other }) => {
          expect(closed.fight.wear).toBeUndefined();
          expect(other.fight.wear).toBe(0);
        },
      },
    ],
  });

  specIt(spec, "break", {
    given: {
      desc: "突進を外して隙のできた岩角の獣の角が、あと少しで折れる",
      run: () => lair(NEXT_TO, opened("charge", 19)),
    },
    when: {
      desc: "隣から殴る",
      run: (s: GameState) => step(s, attackRight).state,
    },
    yields: [
      {
        desc: "角が折れたことを記録に出す",
        run: (s) => expect(s.log).toContain("岩角の獣の角が折れた！"),
      },
      {
        desc: "岩角を 2 つ余分に集める",
        run: (s) => expect(s.bag.materials).toEqual({ "rock-horn": 2 }),
      },
      {
        desc: "HUD のボスの欄に「角折れ」が出る",
        run: (s) => expect(summarizeBoss(s)?.broken).toBe("角折れ"),
      },
    ],
  });

  specIt(spec, "weaken", {
    given: {
      desc: "岩角の獣が突進の構えで、プレイヤーが道すじに残っている",
      run: () => lair(ROW, {}),
    },
    when: {
      desc: "角が折れていないときと折れたときで、突進を受ける",
      run: (s: GameState) => ({
        whole: chargeTaken(s),
        broken: chargeTaken({
          ...s,
          floor: { ...s.floor, boss: { ...freshBoss(), broken: true } },
        }),
      }),
    },
    yields: {
      desc: "角が折れていると痛手が減る（強さ 200% → 130%）",
      run: ({ whole, broken }) => {
        expect(broken).toBeLessThan(whole);
        expect(BOSS_PARTS["horned-beast"]?.weakened).toBe(130);
      },
    },
  });

  specIt(spec, "dragon.tail", {
    given: {
      desc: "なぎ払いを外して隙のできた灰の竜の尾が、あと少しで切れる",
      run: () => lair(NEXT_TO, opened("sweep", 59), true),
    },
    when: {
      desc: "隣から殴る",
      run: (s: GameState) => step(s, attackRight).state,
    },
    yields: [
      {
        desc: "尾を切り落とし、灰竜の鱗を 2 つ余分に集める",
        run: (s) => {
          expect(s.log).toContain("灰の竜の尾を切り落とした！");
          expect(s.bag.materials).toEqual({ "ash-scale": 2 });
        },
      },
      {
        desc: "なぎ払いの強さが 150% から 100% に下がる",
        run: (s) =>
          expect(movePower(s.floor.boss, "ash-dragon", "sweep", 150)).toBe(100),
      },
    ],
  });
});
