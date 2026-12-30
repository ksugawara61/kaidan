import type { GameState } from "../state/types.ts";

export const serialize = (state: GameState): string => JSON.stringify(state);

/**
 * いまの版。開発中（ロードマップの段階 5 まで）は版を上げても古いセーブを直さず、
 * 読めないセーブとして新しい冒険を始める
 */
const CURRENT_VERSION = 15;

const isSaveShape = (
  value: unknown,
): value is { version: unknown } & Record<string, unknown> =>
  typeof value === "object" &&
  value !== null &&
  "version" in value &&
  "map" in value &&
  "player" in value;

/** 形が合わない、または今と違う版のセーブは undefined を返す */
export const deserialize = (json: string): GameState | undefined => {
  try {
    const value: unknown = JSON.parse(json);
    if (isSaveShape(value) && value.version === CURRENT_VERSION) {
      // 起きたこと（events）は 1 手の中だけのものなのでセーブに要らない
      return { ...(value as unknown as GameState), events: [] };
    }
  } catch {
    // 壊れたセーブは捨てる
  }
  return undefined;
};
