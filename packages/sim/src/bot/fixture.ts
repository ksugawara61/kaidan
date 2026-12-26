import { type GameState, newGame, type Tile } from "@kaidan/core";

const TILES: Readonly<Record<string, Tile>> = { "#": "wall", ">": "stairs" };

/**
 * テスト用に盤面の文字列から状態を作る。全部のマスを探索済み・見えているものとする。
 * "#" 壁、"." 床、">" 階段、"@" プレイヤー、"r" ネズミ
 */
export const fixture = (rows: readonly string[]): GameState => {
  const base = newGame(1);
  const width = rows[0]?.length ?? 0;
  const cells = rows.flatMap((row, y) =>
    [...row].map((c, x) => ({ c, pos: { x, y } })),
  );
  const tiles = cells.map(({ c }) => TILES[c] ?? "floor");
  const player = cells.find(({ c }) => c === "@")?.pos ?? { x: 0, y: 0 };
  const enemies = cells
    .filter(({ c }) => c === "r")
    .map(({ pos }, i) => ({
      id: i + 1,
      kind: "rat" as const,
      pos,
      hp: 3,
      maxHp: 3,
      atk: 2,
      def: 0,
      energy: 0,
    }));
  return {
    ...base,
    map: { width, height: rows.length, tiles },
    player: { ...base.player, pos: player },
    enemies,
    explored: tiles.map(() => true),
    visible: tiles.map(() => true),
  };
};
