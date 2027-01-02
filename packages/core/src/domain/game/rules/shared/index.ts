import type { BossState } from "#game/sub-domains/floor/sub-domains/boss/types.ts";
import type { GameEvent, GameState } from "#game/types.ts";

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

/**
 * 区切りを置く。前の区切り（なければ手の始め）から何も起きていなければ置かない。
 * 区切りの盤面は events を空にした今の状態
 */
export const withPause = (state: GameState): GameState =>
  state.events.length && state.events.at(-1)?.type !== "pause"
    ? withEvents(state, { type: "pause", state: { ...state, events: [] } })
    : state;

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
