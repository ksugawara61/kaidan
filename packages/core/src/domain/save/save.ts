import type { GameState } from "../state/types.ts";

export const serialize = (state: GameState): string => JSON.stringify(state);

/** いまの版。版を上げたら、前の版から直す処理を migrate に足す */
const CURRENT_VERSION = 2;

const isSaveShape = (
  value: unknown,
): value is { version: unknown } & Record<string, unknown> =>
  typeof value === "object" &&
  value !== null &&
  "version" in value &&
  "map" in value &&
  "player" in value;

/**
 * 古い版のセーブを今の形に直す。
 * 版 1 はレベルと経験値がないので、Lv 1・経験値 0 として続きから遊べるようにする
 */
const migrate = (value: { version: unknown }): unknown => {
  if (value.version === 1) return { ...value, version: 2, level: 1, xp: 0 };
  return value;
};

/** 形が合わない、または読めない版のセーブは undefined を返す。古い版は今の形に直して返す */
export const deserialize = (json: string): GameState | undefined => {
  try {
    const value: unknown = JSON.parse(json);
    if (!isSaveShape(value)) return undefined;
    const migrated = migrate(value);
    if (isSaveShape(migrated) && migrated.version === CURRENT_VERSION) {
      return migrated as GameState;
    }
  } catch {
    // 壊れたセーブは捨てる
  }
  return undefined;
};
