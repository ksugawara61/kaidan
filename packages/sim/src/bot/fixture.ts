import {
  type Bag,
  type Floor,
  type GameState,
  type Hero,
  type Item,
  ITEM_DEFS,
  type ItemKind,
  newGame,
  type Pos,
  type Tile,
} from "@kaidan/core";

const TILES: Readonly<Record<string, Tile>> = {
  "#": "wall",
  ">": "stairs",
  "=": "stairs",
};

/** プレイヤーの立つマス（"=" は階段の上、"*" は大技が来る床の上） */
const PLAYER = new Set(["@", "=", "*"]);

/** ボスの大技が来る床（"!" と "*"）があれば、なぎ払いの予告を出したボスの状態を作る */
const telegraphed = (
  cells: readonly { c: string; pos: Pos }[],
): Floor["boss"] => {
  const danger = cells.filter(({ c }) => c === "!" || c === "*");
  if (danger.length === 0) return undefined;
  return {
    stunned: 0,
    cooldown: 0,
    enraged: false,
    resisted: {},
    telegraph: {
      move: "sweep",
      wait: 1,
      dir: "up",
      cells: danger.map(({ pos }) => pos),
    },
  };
};

/**
 * テスト用に盤面の文字列から状態を作る。全部のマスを探索済み・見えているものとし、
 * 道具の種類もすべて分かっているものとする。
 * "#" 壁、"." 床、">" 階段、"@" プレイヤー、"=" 階段の上のプレイヤー、"r" ネズミ、
 * "!" ボスの大技が来る床、"*" その上のプレイヤー
 */
export const fixture = (
  rows: readonly string[],
  overrides: Partial<Omit<GameState, "bag" | "hero" | "floor">> & {
    bag?: Partial<Bag>;
    hero?: Partial<Hero>;
    floor?: Partial<Floor>;
  } = {},
): GameState => {
  const base = newGame(1);
  const width = rows[0]?.length ?? 0;
  const cells = rows.flatMap((row, y) =>
    [...row].map((c, x) => ({ c, pos: { x, y } })),
  );
  const tiles = cells.map(({ c }) => TILES[c] ?? "floor");
  const player = cells.find(({ c }) => PLAYER.has(c))?.pos ?? { x: 0, y: 0 };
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
    knowledge: {
      ...base.knowledge,
      identified: Object.keys(ITEM_DEFS) as ItemKind[],
    },
    ...overrides,
    floor: {
      map: { width, height: rows.length, tiles },
      enemies,
      explored: tiles.map(() => true),
      visible: tiles.map(() => true),
      items: [],
      traps: [],
      goldPiles: [],
      materialPiles: [],
      boss: telegraphed(cells),
      rooms: [{ x: 1, y: 1, w: width - 2, h: rows.length - 2 }],
      ...overrides.floor,
    },
    hero: {
      ...base.hero,
      player: { ...base.hero.player, pos: player },
      ...overrides.hero,
    },
    bag: {
      ...base.bag,
      gold: 0,
      inventory: [],
      equipment: {},
      ...overrides.bag,
    },
  };
};

/** テスト用の持ち物 */
export const item = (id: number, kind: Item["kind"], plus = 0): Item => ({
  id,
  kind,
  count: kind === "arrow" ? 5 : 1,
  plus,
});
