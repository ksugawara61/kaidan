import type { BossState } from "../../domain/game/sub-domains/floor/sub-domains/boss/types.ts";
import type { GameEvent, GameState } from "../../domain/game/types.ts";

/** 画面に残すログの行数 */
export const LOG_LIMIT = 5;

/** ログに行を足す。古い行から消え、LOG_LIMIT 行だけ残る */
export const withLog = (log: readonly string[], ...lines: string[]): string[] =>
  [...log, ...lines].slice(-LOG_LIMIT);

/** この手で起きたことを足す */
export const withEvents = (
  state: GameState,
  ...events: GameEvent[]
): GameState => ({ ...state, events: [...state.events, ...events] });

/** プレイヤーの体力を hp にする。減ったなら、減った分を起きたこととして残す */
export const setPlayerHp = (state: GameState, hp: number): GameState => {
  const { player } = state.hero;
  const next = { ...state, hero: { ...state.hero, player: { ...player, hp } } };
  const amount = player.hp - hp;
  return amount > 0
    ? withEvents(next, {
        type: "damage",
        target: player.id,
        pos: player.pos,
        amount,
      })
    : next;
};

/** 最下階のボスの戦いの状態を入れ替える */
export const withBoss = (state: GameState, fight: BossState): GameState => ({
  ...state,
  floor: { ...state.floor, boss: fight },
});
