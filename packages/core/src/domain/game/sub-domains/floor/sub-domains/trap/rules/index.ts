import type { Rng } from "../../../../../../shared/rng/index.ts";
import { afflictPlayer } from "../../../../../rules/condition/index.ts";
import { setPlayerHp, withLog } from "../../../../../rules/shared/index.ts";
import { chebyshev, samePos } from "../../../../../shared/grid/index.ts";
import type { GameState } from "../../../../../types.ts";
import { rustGear } from "../../../../bag/sub-domains/wear/rules/index.ts";
import { randomFloor } from "../../enemy/rules/index.ts";
import { HUNGER_TRAP_LOSS, POISON_TRAP_DAMAGE, TRAP_DEFS } from "../index.ts";
import type { Trap } from "../types.ts";

/** 罠を踏んだ結果。fell なら落とし穴で次の階へ落ちる */
export type TrapResult = { readonly state: GameState; readonly fell: boolean };

const reveal = (state: GameState, trap: Trap): GameState => ({
  ...state,
  floor: {
    ...state.floor,
    traps: state.floor.traps.map((t) =>
      t === trap ? { ...t, found: true } : t,
    ),
  },
});

/** 落とし穴以外の罠の効き目 */
const spring = (state: GameState, rng: Rng, trap: Trap): GameState => {
  const { player } = state.hero;
  switch (trap.kind) {
    case "poison": {
      const hurt = setPlayerHp(
        state,
        Math.max(1, player.hp - POISON_TRAP_DAMAGE),
      );
      return {
        ...hurt,
        hero: {
          ...hurt.hero,
          player: { ...hurt.hero.player, atk: Math.max(1, player.atk - 1) },
        },
        log: withLog(state.log, "毒矢が刺さった。力が抜けた。"),
      };
    }
    case "warp": {
      const to = randomFloor(state, rng) ?? player.pos;
      return {
        ...state,
        hero: { ...state.hero, player: { ...player, pos: to } },
      };
    }
    case "hunger":
      return {
        ...state,
        hero: {
          ...state.hero,
          fullness: Math.max(0, state.hero.fullness - HUNGER_TRAP_LOSS),
        },
        log: withLog(state.log, "おなかが減った。"),
      };
    case "rust":
      return rustGear(state, rng);
    default:
      return afflictPlayer(state, "sleep");
  }
};

/** 足元に罠があれば踏む。見つかっていなかった罠も見えるようになる */
export const stepOnTrap = (state: GameState, rng: Rng): TrapResult => {
  const trap = state.floor.traps.find((t) =>
    samePos(t.pos, state.hero.player.pos),
  );
  if (!trap) return { state, fell: false };
  const stepped = reveal(state, trap);
  const noticed = {
    ...stepped,
    log: withLog(stepped.log, `${TRAP_DEFS[trap.kind].name}を踏んだ！`),
  };
  if (trap.kind === "pit") return { state: noticed, fell: true };
  return { state: spring(noticed, rng, trap), fell: false };
};

/** 周り 8 マスの罠を見つける（手番を使う） */
export const searchAround = (state: GameState): GameState => {
  const near = state.floor.traps.filter(
    (t) => !t.found && chebyshev(t.pos, state.hero.player.pos) <= 1,
  );
  const line = near.length > 0 ? "罠を見つけた。" : "何も見つからなかった。";
  return {
    ...state,
    floor: {
      ...state.floor,
      traps: state.floor.traps.map((t) =>
        near.includes(t) ? { ...t, found: true } : t,
      ),
    },
    log: withLog(state.log, line),
  };
};
