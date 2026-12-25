import type { GameState } from "../state/types.ts";

export const serialize = (state: GameState): string => JSON.stringify(state);

/** 形が合わない、または版が違うセーブは undefined を返す */
export const deserialize = (json: string): GameState | undefined => {
  try {
    const value: unknown = JSON.parse(json);
    if (
      typeof value === "object" &&
      value !== null &&
      "version" in value &&
      value.version === 1 &&
      "map" in value &&
      "player" in value
    ) {
      return value as GameState;
    }
  } catch {
    // 壊れたセーブは捨てる
  }
  return undefined;
};
