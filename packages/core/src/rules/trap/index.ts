import { chebyshev, samePos } from "../../domain/game/shared/grid/index.ts";
import {
  HUNGER_TRAP_LOSS,
  POISON_TRAP_DAMAGE,
  TRAP_DEFS,
} from "../../domain/game/sub-domains/floor/sub-domains/trap/index.ts";
import type { Trap } from "../../domain/game/sub-domains/floor/sub-domains/trap/types.ts";
import type { GameState } from "../../domain/game/types.ts";
import type { Rng } from "../../domain/shared/rng/index.ts";
import { randomFloor } from "../ability/index.ts";
import { afflictPlayer } from "../condition/index.ts";
import { setPlayerHp, withLog } from "../shared/index.ts";
import { rustGear } from "../wear/index.ts";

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
