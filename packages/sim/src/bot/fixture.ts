import {
  type GameState,
  ITEM_DEFS,
  type Item,
  type ItemKind,
  newGame,
  type Tile,
} from "@kaidan/core";

const TILES: Readonly<Record<string, Tile>> = { "#": "wall", ">": "stairs" };

/**
 * テスト用に盤面の文字列から状態を作る。全部のマスを探索済み・見えているものとし、
 * 道具の種類もすべて分かっているものとする。
 * "#" 壁、"." 床、">" 階段、"@" プレイヤー、"r" ネズミ
 */
export const fixture = (
  rows: readonly string[],
  overrides: Partial<GameState> = {},
): GameState => {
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
    items: [],
    traps: [],
    gold: 0,
    goldPiles: [],
    rooms: [{ x: 1, y: 1, w: width - 2, h: rows.length - 2 }],
    inventory: [],
    equipment: {},
    knowledge: {
      ...base.knowledge,
      identified: Object.keys(ITEM_DEFS) as ItemKind[],
    },
    ...overrides,
  };
};

/** テスト用の持ち物 */
export const item = (id: number, kind: Item["kind"], plus = 0): Item => ({
  id,
  kind,
  count: kind === "arrow" ? 5 : 1,
  plus,
});
