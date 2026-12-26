import { NO_INPUT } from "../../domain/input/input.ts";
import type { Input, Spawn, Stage } from "../../domain/state/types.ts";

/**
 * 文字の絵から面を作る。"#" が地面、"." が空、"P" が主人公、"T" が化け狸、"o" が小判、"G" がゴール。
 * 置き物はそのマスの下辺の中央に置く（Tiled と同じ足元の位置）
 */
export const stageOf = (rows: readonly string[]): Stage => {
  const size = 16;
  const kinds: Record<string, Spawn["kind"]> = {
    P: "player",
    T: "tanuki",
    o: "koban",
    G: "goal",
  };
  const cells = rows.flatMap((row, y) => [...row].map((c, x) => ({ c, x, y })));
  return {
    map: {
      width: rows[0]?.length ?? 0,
      height: rows.length,
      tileSize: size,
      tiles: cells.map(({ c }) => (c === "#" ? 1 : 0)),
    },
    decor: cells.map(() => 0),
    spawns: cells.flatMap(({ c, x, y }) => {
      const kind = kinds[c];
      return kind ? [{ kind, x: x * size + size / 2, y: (y + 1) * size }] : [];
    }),
  };
};

/** 押すボタンだけを書いた入力 */
export const inputOf = (keys: Partial<Input> = {}): Input => ({
  ...NO_INPUT,
  ...keys,
});
