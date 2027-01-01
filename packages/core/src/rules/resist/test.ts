import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import {
  freshBoss,
  spellPower,
} from "../../domain/game/sub-domains/floor/sub-domains/boss/index.ts";
import type { Enemy } from "../../domain/game/sub-domains/floor/sub-domains/enemy/types.ts";
import type { GameState } from "../../domain/game/types.ts";
import type { Rng } from "../../domain/shared/rng/index.ts";
import { bossTurn } from "../fight/index.ts";
import { useSkill } from "../skill/index.ts";
import { fixture, withOver } from "../turn/fixture.ts";
import { afflictBoss } from "./index.ts";
import { spec } from "./spec.ts";

/** いつも小さいほうを返す乱数（大技はいつも出す） */
const LOW: Rng = {
  next: () => 0,
  int: (min) => min,
  pick: (xs) => xs[0] as never,
  state: () => 1,
};

const ROW = [
  "##############",
  "#............#",
  "#.@.......B..#",
  "#............#",
  "##############",
];

/** 岩角の洞の最下階で、岩角の獣と同じ段の離れた所にプレイヤーがいる */
const arena = (): GameState =>
  withOver(fixture(ROW), {
    dungeon: "shallow",
    depth: 5,
    floor: { boss: freshBoss() },
  });

const bossOf = (s: GameState): Enemy => {
  const boss = s.floor.enemies[0];
  if (!boss) throw new Error("ボスがいない");
  return boss;
};

/** 祈って戻った体力 */
const prayed = (state: GameState): number =>
  useSkill(state, "pray").hero.player.hp - state.hero.player.hp;

const turn = (s: GameState) => bossTurn(s, { rng: LOW, armor: 0 }, bossOf(s));

describe("resist", () => {
  specIt(spec, "seal", {
    given: {
      desc: "突進の予告中のボス",
      run: () => turn(arena()).state,
    },
    when: {
      desc: "封印の杖を当てる",
      run: (s: GameState) => {
        const sealed = afflictBoss(s, bossOf(s), "sealed");
        return { sealed, next: turn(sealed) };
      },
    },
    yields: [
      {
        desc: "予告が消える",
        run: ({ sealed }) =>
          expect(sealed.floor.boss?.telegraph).toBeUndefined(),
      },
      {
        desc: "封印は 6 手だけ効き、そのあいだ大技を予告しない",
        run: ({ sealed, next }) => {
          expect(bossOf(sealed).conditions?.sealed).toBe(6);
          expect(next.done).toBe(false);
          expect(next.state.floor.boss?.telegraph).toBeUndefined();
        },
      },
    ],
  });
  specIt(spec, "resist.sleep", {
    given: { desc: "ボス", run: () => arena() },
    when: {
      desc: "眠りを 4 回かける",
      run: (s: GameState) => {
        const turns: (number | undefined)[] = [];
        let state = s;
        for (let n = 0; n < 4; n++) {
          const boss = { ...bossOf(state), conditions: {} };
          state = afflictBoss(state, boss, "sleep");
          turns.push(bossOf(state).conditions?.sleep);
          state = {
            ...state,
            floor: {
              ...state.floor,
              enemies: [{ ...bossOf(state), conditions: {} }],
            },
          };
        }
        return { turns, state };
      },
    },
    yields: [
      {
        desc: "3 手・2 手・1 手と短くなる",
        run: ({ turns }) => expect(turns.slice(0, 3)).toEqual([3, 2, 1]),
      },
      {
        desc: "4 回目は効かない",
        run: ({ turns, state }) => {
          expect(turns[3]).toBeUndefined();
          expect(state.log).toContain("岩角の獣には効かなかった。");
        },
      },
    ],
  });
  specIt(spec, "resist.confuse", {
    given: { desc: "ボス", run: () => arena() },
    when: {
      desc: "混乱させる",
      run: (s: GameState) => afflictBoss(s, bossOf(s), "confused"),
    },
    yields: {
      desc: "効かない",
      run: (next: GameState) => {
        expect(bossOf(next).conditions?.confused).toBeUndefined();
        expect(next.log).toContain("岩角の獣には効かなかった。");
      },
    },
  });
  specIt(spec, "magic.half", {
    when: {
      desc: "強さ 20 の魔法を岩角の獣・灰の竜・ネズミに当てる",
      run: () => [
        spellPower("horned-beast", 20),
        spellPower("ash-dragon", 20),
        spellPower("rat", 20),
      ],
    },
    yields: {
      desc: "岩角の獣には半分の 10、魔法に強い灰の竜には 6、ネズミには 20 通る",
      run: (powers: number[]) => expect(powers).toEqual([10, 6, 20]),
    },
  });

  specIt(spec, "pray.boss", {
    given: {
      desc: "体力 5 / 20 の僧侶",
      run: () =>
        fixture(ROW, {
          playerHp: 5,
          fullness: 50,
          progress: { job: "priest" },
        }),
    },
    when: {
      desc: "岩角の獣の大部屋・灰の竜の大部屋・道中で祈る",
      run: (s: GameState) => {
        const lair = { ...s, floor: { ...s.floor, boss: freshBoss() } };
        return {
          beast: prayed({ ...lair, dungeon: "shallow" }),
          dragon: prayed({ ...lair, dungeon: "deep" }),
          road: prayed(s),
        };
      },
    },
    yields: [
      {
        desc: "岩角の獣の前ではふだんの 15% しか届かず 2 戻る",
        run: ({ beast }) => expect(beast).toBe(2),
      },
      {
        desc: "灰の竜の前ではふだんの 40% で 4 戻る",
        run: ({ dragon }) => expect(dragon).toBe(4),
      },
      {
        desc: "道中ではいつもどおり最大の 4 割（8）戻る",
        run: ({ road }) => expect(road).toBe(8),
      },
    ],
  });
});
