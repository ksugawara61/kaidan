import { ENEMY_STATS } from "../../domain/enemy/enemies.ts";
import type {
  Enemy,
  EnemyKind,
  GameState,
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

/**
 * テスト用に盤面の文字列から状態を作る。
 * "#" 壁、"." 床、">" 階段、"@" プレイヤー、"r" ネズミ、"o" オーク、"b" コウモリ。
 */
export const fixture = (
  rows: readonly string[],
  overrides: { playerHp?: number; enemyHp?: number; xp?: number } = {},
): GameState => {
  const width = rows[0]?.length ?? 0;
  let player: Pos = { x: 0, y: 0 };
  const enemies: Enemy[] = [];
  rows.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c === "@") player = { x, y };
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
    version: 4,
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
    explored: visible,
    visible,
    log: [],
    status: "playing",
    nextId: enemies.length + 1,
  };
};
