import { ENEMY_STATS } from "../../domain/enemy/enemies.ts";
import type {
  Enemy,
  EnemyKind,
  Equipment,
  FloorItem,
  GameState,
  Item,
  ItemKind,
  Pos,
  Tile,
} from "../../domain/state/types.ts";
import { computeFov } from "../../systems/fov/fov.ts";

const ENEMY_CHARS: Readonly<Record<string, EnemyKind>> = {
  r: "rat",
  o: "orc",
  b: "bat",
};

const TILES: Readonly<Record<string, Tile>> = { "#": "wall", ">": "stairs" };

/** テスト用の道具。id は 100 から振る */
export const testItem = (
  kind: ItemKind,
  overrides: Partial<Omit<Item, "kind">> = {},
): Item => ({ id: 100, kind, count: 1, plus: 0, ...overrides });

/**
 * テスト用に盤面の文字列から状態を作る。
 * "#" 壁、"." 床、">" 階段、"@" プレイヤー、"r" ネズミ、"o" オーク、"b" コウモリ、"!" 床のパン。
 */
export const fixture = (
  rows: readonly string[],
  overrides: {
    playerHp?: number;
    enemyHp?: number;
    xp?: number;
    inventory?: Item[];
    equipment?: Equipment;
    fullness?: number;
  } = {},
): GameState => {
  const items: FloorItem[] = [];
  const width = rows[0]?.length ?? 0;
  let player: Pos = { x: 0, y: 0 };
  const enemies: Enemy[] = [];
  rows.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c === "@") player = { x, y };
      if (c === "!") items.push({ pos: { x, y }, item: testItem("bread") });
      const kind = ENEMY_CHARS[c];
      if (!kind) return;
      const { hp, atk, def } = ENEMY_STATS[kind];
      const actualHp = overrides.enemyHp ?? hp;
      enemies.push({
        id: enemies.length + 1,
        kind,
        pos: { x, y },
        hp: actualHp,
        maxHp: hp,
        atk,
        def,
        energy: 0,
      });
    }),
  );
  const map = {
    width,
    height: rows.length,
    tiles: rows.flatMap((row) => [...row].map((c) => TILES[c] ?? "floor")),
  };
  const visible = computeFov(map, player, 8);
  const hp = overrides.playerHp ?? 20;
  return {
    version: 5,
    seed: 1,
    rngState: 1,
    depth: 1,
    turn: 0,
    map,
    player: { id: 0, pos: player, hp, maxHp: 20, atk: 4, def: 1 },
    facing: "down",
    level: 1,
    xp: overrides.xp ?? 0,
    enemies,
    items,
    inventory: overrides.inventory ?? [],
    equipment: overrides.equipment ?? {},
    fullness: overrides.fullness ?? 100,
    maxFullness: 100,
    explored: visible,
    visible,
    log: [],
    status: "playing",
    nextId: enemies.length + 1,
  };
};
