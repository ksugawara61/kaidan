import type {
  Actor,
  Condition,
  Dir,
  EnemyKind,
  GameSummary,
  GoldPile,
  ItemKind,
  ItemLook,
  TrapKind,
} from "@kaidan/core";
import type { PanGestureHandlerEventPayload } from "react-native-gesture-handler";

/** 状態異常ごとのキャラクターの色（絵に掛け合わせる）。いくつもかかっていれば先に書いたもの */
const CONDITION_TINTS: readonly (readonly [Condition, string])[] = [
  ["sleep", "#7f8cff"],
  ["confused", "#ffe066"],
  ["sealed", "#c084fc"],
  ["slow", "#9aa0a6"],
  ["fast", "#ff9a8a"],
];

/** キャラクターの絵に掛け合わせる色。状態異常がなければ白（そのまま） */
export const transformTint = (actor: Pick<Actor, "conditions">): string =>
  CONDITION_TINTS.find(([c]) => (actor.conditions?.[c] ?? 0) > 0)?.[1] ??
  "#ffffff";

/** これより短いスワイプは移動にしない（指のぶれをタップ扱いにする） */
const SWIPE_THRESHOLD = 24;

/**
 * 敵の絵（assets/sprites/enemies.png、scripts/enemy-sprites.mjs が作る）の何段目か。
 * 1 段に待機 2・歩き 4・攻撃 2 コマが並ぶ
 */
const ENEMY_ROWS: Readonly<Record<EnemyKind, number>> = {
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
  "tablet-purify": 8,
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

/** 絵の並んだ画像ごとの、横と縦の絵の数（どれも 1 枚 32px。数字だけは 0〜9 が横に並ぶ） */
const SHEETS = {
  hero: { cols: 8, rows: 4 },
  enemies: { cols: 8, rows: 15 },
  items: { cols: 8, rows: 3 },
  digits: { cols: 10, rows: 1 },
} as const;

/** 絵の並んだ画像の、どの絵を貼るかを UV のずらしと倍率にする（three の Texture の offset・repeat） */
export type SpriteUvView = {
  /** どの画像の絵か */
  sheet: keyof typeof SHEETS;
  offsetX: number;
  offsetY: number;
  repeatX: number;
  repeatY: number;
};

/** 盤面に重ねて出すログの行数。これより古い行は出さない */
const LOG_LINES = 3;

/** HUD に出す数値 */
export type HudView = Pick<
  GameSummary,
  | "depth"
  | "goalDepth"
  | "hp"
  | "maxHp"
  | "level"
  | "xp"
  | "nextXp"
  | "atk"
  | "def"
  | "fullness"
  | "maxFullness"
  | "gold"
>;

/** 盤面に重ねて出す、かかっている状態異常と直近のログ（古い順） */
export type LogView = Pick<GameSummary, "conditions" | "log">;

/** HUD・盤面に重ねるログ・ボタンの出し分け・パッドの向き（持ち物の画面は inventory/transform.ts） */
export type DungeonView = {
  hud: HudView;
  log: LogView;
  /** 足元。階段なら「降りる」、道具なら「拾う」を出す */
  spot: "stairs" | "item" | "none";
  /** 冒険が終わった（パッドを押せなくする） */
  over: boolean;
  facing: Dir;
};

/** core がまとめた値（summarizeGame）を、HUD・ログ・ボタンに出す形に分ける。ログは直近の数行だけ */
export const transformDungeon = (summary: GameSummary): DungeonView => {
  const { inventory: _items, inventoryLimit: _limit, ...rest } = summary;
  const { status, onStairs, underfoot, facing, conditions, log, ...hud } = rest;
  return {
    hud,
    log: { conditions, log: log.slice(-LOG_LINES) },
    spot: onStairs ? "stairs" : underfoot !== undefined ? "item" : "none",
    over: status !== "playing",
    facing,
  };
};

/** 右から時計回りに 45° ずつの向き（画面の y は下が正） */
const SWIPE_DIRS: readonly Dir[] = [
  "right",
  "down-right",
  "down",
  "down-left",
  "left",
  "up-left",
  "up",
  "up-right",
];

/** スワイプの移動量を 8 方向に丸める（45° ずつの扇形）。短すぎるときは undefined */
export const transformSwipe = (
  event: Pick<PanGestureHandlerEventPayload, "translationX" | "translationY">,
): Dir | undefined => {
  const { translationX: dx, translationY: dy } = event;
  if (Math.hypot(dx, dy) < SWIPE_THRESHOLD) return undefined;
  const sector = Math.round(Math.atan2(dy, dx) / (Math.PI / 4));
  return SWIPE_DIRS[(sector + 8) % 8];
};

/**
 * キャラクターか道具の絵が、その画像の何番目の絵か（左上から右へ数える）。
 * 敵は待機の 1 コマ目、undefined ならプレイヤーの下向きの 1 コマ目
 */
export const transformSprite = (
  kind: EnemyKind | ItemKind | ItemLook | TrapKind | GoldPile | undefined,
): number => {
  if (kind === undefined) return 0;
  if (typeof kind === "object") return GOLD_CELL;
  if (TRAP_KINDS.includes(kind as TrapKind)) return TRAP_CELL;
  if (kind in ENEMY_ROWS)
    return ENEMY_ROWS[kind as EnemyKind] * SHEETS.enemies.cols;
  if (kind in LOOK_CELLS) return LOOK_CELLS[kind as ItemLook];
  return ITEM_CELLS[kind as ItemKind];
};

/**
 * 敵・道具の種類か薬・石板の見た目、お金の山（undefined ならプレイヤー）の絵の UV。
 * three の UV は左下が原点なので、行は下から数え直す
 */
export const transformSpriteUv = (
  kind: EnemyKind | ItemKind | ItemLook | TrapKind | GoldPile | undefined,
): SpriteUvView => {
  const sheet =
    kind === undefined
      ? "hero"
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
