import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { fixture } from "#game/rules/turn/fixture.ts";
import { step } from "#game/rules/turn/index.ts";
import type { GameState } from "#game/types.ts";
import type { Rng } from "#shared/rng/index.ts";
import type { Enemy } from "../enemy/types.ts";
import { freshBoss } from "./index.ts";
import { BOSS_PARTS, movePower, wearPart } from "./parts.ts";
import { bossTurn } from "./rules/fight/index.ts";
import { summarizeBoss } from "./rules/index.ts";
import { BOSS_SIZES, bossSize, SIZE_PERCENT, sizeFactor } from "./size.ts";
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

  specIt(spec, "size", {
    given: {
      desc: "同じシードの冒険 2 つと、違うシードの冒険",
      run: () => [7, 7, 8],
    },
    when: {
      desc: "倒した岩角の獣の大きさを測る",
      run: (seeds: number[]) => seeds.map((s) => bossSize("horned-beast", s)),
    },
    yields: [
      {
        desc: "同じシードなら同じ大きさ",
        run: (sizes) => expect(sizes[0]).toEqual(sizes[1]),
      },
      {
        desc: "シードが違えば大きさも違う",
        run: (sizes) => expect(sizes[0]).not.toEqual(sizes[2]),
      },
      {
        desc: "ボスでない敵には大きさがない",
        run: () => expect(bossSize("rat", 7)).toBeUndefined(),
      },
    ],
  });

  specIt(spec, "size.range", {
    given: {
      desc: "シード 0〜1999 の冒険",
      run: () => Array.from({ length: 2000 }, (_, i) => i),
    },
    when: {
      desc: "4 種類のボスの大きさを測る",
      run: (seeds: number[]) =>
        (["horned-beast", "moss-toad", "frost-wolf", "ash-dragon"] as const)
          .flatMap((kind) => seeds.map((s) => ({ kind, s })))
          .map(({ kind, s }) => ({ kind, f: sizeFactor(s, kind) / 10000 })),
    },
    yields: [
      {
        desc: "身長はふつうの 85〜120% に収まり、両端近くはまれ",
        run: (xs: { f: number }[]) => {
          const fs = xs.map((x) => x.f);
          expect(Math.min(...fs)).toBeGreaterThanOrEqual(
            SIZE_PERCENT.min / 100,
          );
          expect(Math.max(...fs)).toBeLessThanOrEqual(SIZE_PERCENT.max / 100);
          // 上の 5%（116.5% より上）に入るのは 1% ほど
          const top = fs.filter((f) => f > 1.165).length / fs.length;
          expect(top).toBeLessThan(0.02);
        },
      },
      {
        desc: "体重は身長の倍率の 3 乗で決まる",
        run: () => {
          const f = sizeFactor(0, "frost-wolf") / 10000;
          expect(bossSize("frost-wolf", 0)).toEqual({
            height: Math.round((BOSS_SIZES["frost-wolf"]?.height ?? 0) * f),
            weight: Math.round(
              (BOSS_SIZES["frost-wolf"]?.weight ?? 0) * f ** 3,
            ),
          });
        },
      },
    ],
  });
});
