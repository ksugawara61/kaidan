import type {
  EnemyKind,
  GoldPile,
  ItemKind,
  ItemLook,
  MaterialKind,
  TrapKind,
} from "@kaidan/core";

/**
 * 敵の絵（assets/sprites/enemies.png、scripts/enemy-sprites.mjs が作る）で、何番目の種類か。
 * 種類ごとに横・正面・背面の 3 段（ENEMY_VIEWS）があり、1 段に待機 2・歩き 4・攻撃 2 コマが並ぶ
 */
const ENEMY_ROWS: Readonly<Record<Exclude<EnemyKind, BossKind>, number>> = {
  rat: 0,
  goblin: 1,
  orc: 2,
  bat: 3,
  jelly: 4,
  thief: 5,
  rustbug: 6,
  mage: 7,
  sleeper: 8,
  wraith: 9,
  brute: 10,
  berserker: 11,
  sorcerer: 12,
  knight: 13,
  shopkeeper: 14,
};
/** 敵・ボス 1 種類あたりの段の数（横・正面・背面） */
const ENEMY_VIEWS = 3;
/** ボス（2×2 のマスを占める敵） */
type BossKind = "horned-beast" | "ash-dragon" | "moss-toad" | "frost-wolf";
/**
 * ボスの絵（assets/sprites/bosses.png、scripts/boss-sprites.mjs が作る）で、何番目の種類か。
 * 1 コマ 64px（ふつうの敵の 4 倍の広さ）で、並び（横・正面・背面の 3 段ずつ）は敵の絵と同じ
 */
const BOSS_ROWS: Readonly<Record<BossKind, number>> = {
  "horned-beast": 0,
  "ash-dragon": 1,
  "moss-toad": 2,
  "frost-wolf": 3,
};
/**
 * 床に置く物の絵（assets/sprites/items.png、scripts/item-sprites.mjs が作る）の、左上から右へ数えた番号。
 * 薬・石板・杖は見た目（冒険ごとに種類へ割り当てられる）で引き、正体は絵から分からない
 */
const LOOK_CELLS: Readonly<Record<ItemLook, number>> = {
  "gray-flask": 0,
  "green-flask": 1,
  "red-flask": 2,
  "blue-flask": 3,
  "gray-vial": 4,
  "green-vial": 5,
  "red-vial": 6,
  "blue-vial": 7,
  tomb: 8,
  tablet: 9,
  "violet-staff": 10,
  "crooked-staff": 11,
};
/** 種類で引く道具の絵。薬・石板・杖は見た目がないときだけ使う */
const ITEM_CELLS: Readonly<Record<ItemKind, number>> = {
  "potion-heal": 2,
  "potion-life": 1,
  "potion-strength": 3,
  "potion-poison": 0,
  "potion-sleep": 4,
  "potion-confuse": 5,
  "potion-haste": 7,
  "tablet-blast": 9,
  "tablet-map": 8,
  "tablet-identify": 9,
  "tablet-hunger": 9,
  "tablet-sleep": 8,
  "staff-sleep": 10,
  "staff-slow": 11,
  "staff-seal": 10,
  "staff-knock": 11,
  "staff-bolt": 10,
  bread: 12,
  "big-bread": 13,
  arrow: 14,
  dagger: 15,
  sword: 16,
  axe: 17,
  "wood-shield": 18,
  "iron-shield": 19,
  whetstone: 22,
  // 工房の装備は、今は同じ形の剣と盾の絵を使う
  "horn-sword": 16,
  "moss-sword": 16,
  "frost-sword": 16,
  "ash-sword": 16,
  "horn-shield": 19,
  "moss-shield": 19,
  "frost-shield": 19,
  "ash-shield": 19,
};
/** 道中の床に落ちている素材の絵。ボスの素材は床に落ちないので絵がない */
const MATERIAL_CELLS: Readonly<Partial<Record<MaterialKind, number>>> = {
  bone: 23,
  scrap: 24,
};
/** 床のお金（金貨の山）と、見つかった罠（種類によらず同じ絵） */
const GOLD_CELL = 20;
const TRAP_CELL = 21;
const TRAP_KINDS: readonly TrapKind[] = [
  "pit",
  "poison",
  "warp",
  "hunger",
  "rust",
  "sleep",
];

/** 絵の並んだ画像ごとの、横と縦の絵の数（ボスは 1 枚 64px、ほかは 32px。数字だけは 0〜9 が横に並ぶ） */
const SHEETS = {
  hero: { cols: 8, rows: 16 },
  enemies: { cols: 8, rows: 15 * ENEMY_VIEWS },
  bosses: { cols: 8, rows: 4 * ENEMY_VIEWS },
  items: { cols: 8, rows: 4 },
  digits: { cols: 10, rows: 1 },
} as const;

/** 絵を引く物。敵・道具の種類か薬・石板の見た目、罠、床の素材、お金の山（undefined ならプレイヤー） */
type SpriteKind =
  | EnemyKind
  | ItemKind
  | ItemLook
  | TrapKind
  | MaterialKind
  | GoldPile
  | undefined;

/** 絵の並んだ画像の、どの絵を貼るかを UV のずらしと倍率にする（three の Texture の offset・repeat） */
export type SpriteUvView = {
  /** どの画像の絵か */
  sheet: keyof typeof SHEETS;
  offsetX: number;
  offsetY: number;
  repeatX: number;
  repeatY: number;
};

/**
 * キャラクターか道具の絵が、その画像の何番目の絵か（左上から右へ数える）。
 * 敵は横向きの待機の 1 コマ目、undefined ならプレイヤーの下向きの 1 コマ目
 */
export const transformSprite = (kind: SpriteKind): number => {
  if (kind === undefined) return 0;
  if (typeof kind === "object") return GOLD_CELL;
  if (kind in MATERIAL_CELLS) return MATERIAL_CELLS[kind as MaterialKind] ?? 0;
  if (TRAP_KINDS.includes(kind as TrapKind)) return TRAP_CELL;
  if (kind in BOSS_ROWS)
    return BOSS_ROWS[kind as BossKind] * ENEMY_VIEWS * SHEETS.bosses.cols;
  if (kind in ENEMY_ROWS)
    return (
      ENEMY_ROWS[kind as keyof typeof ENEMY_ROWS] *
      ENEMY_VIEWS *
      SHEETS.enemies.cols
    );
  if (kind in LOOK_CELLS) return LOOK_CELLS[kind as ItemLook];
  return ITEM_CELLS[kind as ItemKind];
};

/**
 * 敵・道具の種類か薬・石板の見た目、お金の山（undefined ならプレイヤー）の絵の UV。
 * three の UV は左下が原点なので、行は下から数え直す
 */
export const transformSpriteUv = (kind: SpriteKind): SpriteUvView => {
  const sheet =
    kind === undefined
      ? "hero"
      : typeof kind === "string" && kind in BOSS_ROWS
        ? "bosses"
        : typeof kind === "string" && kind in ENEMY_ROWS
          ? "enemies"
          : "items";
  const { cols, rows } = SHEETS[sheet];
  const index = transformSprite(kind);
  return {
    sheet,
    offsetX: (index % cols) / cols,
    offsetY: 1 - (Math.floor(index / cols) + 1) / rows,
    repeatX: 1 / cols,
    repeatY: 1 / rows,
  };
};
