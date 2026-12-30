import { ENEMY_STATS } from "../../domain/enemy/stats.ts";
import { ITEM_DEFS } from "../../domain/item/defs.ts";
import {
  createKnowledge,
  isUnidentifiedKind,
} from "../../domain/knowledge/knowledge.ts";
import { createRng } from "../../domain/rng/rng.ts";
import type {
  Action,
  Enemy,
  EnemyKind,
  Equipment,
  FloorItem,
  GameState,
  Item,
  ItemKind,
  Knowledge,
  Pos,
  Tile,
} from "../../domain/state/types.ts";
import { computeFov } from "../../systems/fov/fov.ts";
import { step } from "./game.ts";

const ENEMY_CHARS: Readonly<Record<string, EnemyKind>> = {
  r: "rat",
  o: "orc",
  b: "bat",
  j: "jelly",
  t: "thief",
  u: "rustbug",
  m: "mage",
  s: "sleeper",
  w: "wraith",
};

const TILES: Readonly<Record<string, Tile>> = { "#": "wall", ">": "stairs" };

/** テスト用の道具。id は 100 から振る */
export const testItem = (
  kind: ItemKind,
  overrides: Partial<Omit<Item, "kind">> = {},
): Item => ({ id: 100, kind, count: 1, plus: 0, ...overrides });

/** テスト用の見た目の割り当て。既定ではすべての種類が分かっている */
export const testKnowledge = (identified = true): Knowledge => ({
  ...createKnowledge(createRng(1)),
  identified: identified
    ? (Object.keys(ITEM_DEFS) as ItemKind[]).filter(isUnidentifiedKind)
    : [],
});

/**
 * テスト用に盤面の文字列から状態を作る。
 * "#" 壁、"." 床、">" 階段、"@" プレイヤー、"r" ネズミ、"o" オーク、"b" コウモリ、"!" 床のパン。
 * 特技を持つ敵は "j" ゼリー、"t" こそ泥、"u" サビムシ、"m" 影の術師、"s" 眠り蜘蛛、"w" 吸い取り霊。
 */
export const fixture = (
  rows: readonly string[],
  overrides: {
    playerHp?: number;
    enemyHp?: number;
    xp?: number;
    /** 職業とレベル（既定は剣士の Lv 1） */
    progress?: Partial<Pick<GameState, "job" | "level">>;
    inventory?: Item[];
    equipment?: Equipment;
    fullness?: number;
    knowledge?: Knowledge;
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
    version: 12,
    seed: 1,
    job: "swordsman",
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
    traps: [],
    gold: 0,
    goldPiles: [],
    // 壁の内側をまるごと 1 つの明るい部屋とみなす
    rooms: [{ x: 1, y: 1, w: width - 2, h: rows.length - 2 }],
    inventory: overrides.inventory ?? [],
    equipment: overrides.equipment ?? {},
    knowledge: overrides.knowledge ?? testKnowledge(),
    fullness: overrides.fullness ?? 100,
    maxFullness: 100,
    explored: visible,
    visible,
    log: [],
    events: [],
    status: "playing",
    nextId: enemies.length + 1,
    ...overrides.progress,
  };
};

/** テスト用に 1 手進めた状態だけを返す（起きたことを見ないテスト向け） */
export const advance = (state: GameState, action: Action): GameState =>
  step(state, action).state;
