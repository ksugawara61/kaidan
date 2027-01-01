import type { Action } from "../../domain/game/action.ts";
import { ITEM_DEFS } from "../../domain/game/shared/item/defs.ts";
import { ENEMY_STATS } from "../../domain/game/sub-domains/floor/sub-domains/enemy/stats.ts";
import type { Enemy } from "../../domain/game/sub-domains/floor/sub-domains/enemy/types.ts";
import {
  createKnowledge,
  isUnidentifiedKind,
} from "../../domain/game/sub-domains/knowledge/index.ts";
import type {
  Bag,
  Dir,
  Floor,
  Hero,
  EnemyKind,
  Equipment,
  FloorItem,
  GameState,
  Item,
  ItemKind,
  Knowledge,
  Pos,
  Tile,
} from "../../domain/game/types.ts";
import { createRng } from "../../domain/shared/rng/index.ts";
import { computeFov } from "../../systems/fov/fov.ts";
import { step } from "./index.ts";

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
  B: "horned-beast",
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

/** テスト用のプレイヤー。体力 20・攻 4・防 1 で、既定では下を向き満腹度は 100 */
const testHero = (
  pos: Pos,
  overrides: Partial<Record<"playerHp" | "xp" | "fullness", number>> & {
    progress?: { level?: number };
    facing?: Dir;
  },
): Hero => ({
  player: {
    id: 0,
    pos,
    hp: overrides.playerHp ?? 20,
    maxHp: 20,
    atk: 4,
    def: 1,
  },
  facing: overrides.facing ?? "down",
  level: overrides.progress?.level ?? 1,
  xp: overrides.xp ?? 0,
  fullness: overrides.fullness ?? 100,
  maxFullness: 100,
});

/**
 * テスト用に盤面の文字列から状態を作る。
 * "#" 壁、"." 床、">" 階段、"@" プレイヤー、"r" ネズミ、"o" オーク、"b" コウモリ、"!" 床のパン。
 * 特技を持つ敵は "j" ゼリー、"t" こそ泥、"u" サビムシ、"m" 影の術師、"s" 眠り蜘蛛、"w" 吸い取り霊。
 * "B" は 2 × 2 のボス（岩角の獣）の左上で、残りの 3 マスは "." で書く。
 */
export const fixture = (
  rows: readonly string[],
  overrides: {
    playerHp?: number;
    enemyHp?: number;
    xp?: number;
    /** 職業とレベル（既定は剣士の Lv 1） */
    progress?: Partial<Pick<GameState, "job"> & Pick<Hero, "level">>;
    inventory?: Item[];
    equipment?: Equipment;
    fullness?: number;
    /** プレイヤーの向き（既定は下） */
    facing?: Dir;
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
  return {
    version: 21,
    seed: 1,
    dungeon: "deep",
    rngState: 1,
    depth: 1,
    turn: 0,
    floor: {
      map,
      enemies,
      items,
      traps: [],
      goldPiles: [],
      materialPiles: [],
      // 壁の内側をまるごと 1 つの明るい部屋とみなす
      rooms: [{ x: 1, y: 1, w: width - 2, h: rows.length - 2 }],
      explored: visible,
      visible,
    },
    hero: testHero(player, overrides),
    bag: {
      gold: 0,
      materials: {},
      inventory: overrides.inventory ?? [],
      equipment: overrides.equipment ?? {},
    },
    knowledge: overrides.knowledge ?? testKnowledge(),
    log: [],
    events: [],
    status: "playing",
    nextId: enemies.length + 1,
    job: overrides.progress?.job ?? "swordsman",
  };
};

/** テスト用の上書き。子の領域（bag・hero・floor）は中の項目ごとに上書きできる */
export type Over = Partial<Omit<GameState, "bag" | "hero" | "floor">> & {
  readonly bag?: Partial<Bag>;
  readonly hero?: Partial<Hero>;
  readonly floor?: Partial<Floor>;
};

/** 状態に over を重ねる。子の領域は中身を混ぜる */
export const withOver = (state: GameState, over: Over): GameState => ({
  ...state,
  ...over,
  bag: { ...state.bag, ...over.bag },
  hero: { ...state.hero, ...over.hero },
  floor: { ...state.floor, ...over.floor },
});

/** テスト用に 1 手進めた状態だけを返す（起きたことを見ないテスト向け） */
export const advance = (state: GameState, action: Action): GameState =>
  step(state, action).state;

/** テスト用の店主の id */
export const KEEPER_ID = 99;

/**
 * テスト用の店。左の 2 マスが店の外、右の 6 マスが店で、店の左の 3 マスが風呂敷、店主はその右隣（x = 6）に立つ。
 * プレイヤーは風呂敷の左端（x = 3）にいて、右隣にパン（50 ゴールド）が並んでいる
 */
export const shopFixture = (gold: number, over: Over = {}): GameState =>
  withOver(
    withOver(fixture(["##########", "#..@.....#", "##########"]), {
      floor: {
        rooms: [
          { x: 1, y: 1, w: 2, h: 1 },
          { x: 3, y: 1, w: 6, h: 1 },
        ],
        shop: {
          room: 1,
          keeper: KEEPER_ID,
          angry: false,
          mat: { x: 3, y: 1, w: 3, h: 1 },
        },
        enemies: [
          {
            id: KEEPER_ID,
            kind: "shopkeeper",
            pos: { x: 6, y: 1 },
            hp: 80,
            maxHp: 80,
            atk: 14,
            def: 6,
            energy: 0,
          },
        ],
        items: [{ pos: { x: 4, y: 1 }, item: testItem("bread"), price: 50 }],
      },
      bag: { gold },
    }),
    over,
  );
