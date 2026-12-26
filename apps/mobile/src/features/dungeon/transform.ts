import type {
  Dir,
  EnemyKind,
  GameSummary,
  GoldPile,
  ItemKind,
  ItemLook,
  TrapKind,
} from "@kaidan/core";
import type { PanGestureHandlerEventPayload } from "react-native-gesture-handler";

/** これより短いスワイプは移動にしない（指のぶれをタップ扱いにする） */
const SWIPE_THRESHOLD = 24;

/**
 * キャラクターの絵。Kenney「Tiny Dungeon」（CC0）の tilemap_packed.png（16px のマスが 12 列×11 行）の
 * 何番目のマスかを、左上から右へ数えた番号で書く
 */
const ENEMY_SPRITES: Readonly<Record<EnemyKind, number>> = {
  rat: 123,
  goblin: 110,
  orc: 109,
  bat: 120,
  jelly: 108,
  thief: 112,
  rustbug: 124,
  mage: 111,
  sleeper: 122,
  wraith: 121,
  brute: 86,
  berserker: 87,
  sorcerer: 100,
  knight: 97,
  shopkeeper: 84,
};
const PLAYER_SPRITE = 96;
/** 見つかった罠（種類によらず同じ絵） */
const TRAP_SPRITE = 41;
/** 床のお金は小さな宝箱で描く */
const GOLD_SPRITE = 89;
const TRAP_KINDS: readonly TrapKind[] = [
  "pit",
  "poison",
  "warp",
  "hunger",
  "rust",
  "sleep",
];
const ITEM_SPRITES: Readonly<Record<ItemKind, number>> = {
  bread: 66,
  "big-bread": 66,
  "potion-heal": 115,
  "potion-life": 114,
  "potion-strength": 116,
  "potion-poison": 113,
  "potion-sleep": 125,
  "potion-confuse": 126,
  "potion-haste": 128,
  "tablet-blast": 65,
  "tablet-map": 64,
  "tablet-identify": 65,
  "tablet-purify": 64,
  "tablet-hunger": 65,
  "tablet-sleep": 64,
  "staff-sleep": 129,
  "staff-slow": 130,
  "staff-seal": 129,
  "staff-knock": 130,
  "staff-bolt": 129,
  arrow: 131,
  dagger: 103,
  sword: 104,
  axe: 118,
  "wood-shield": 101,
  "iron-shield": 102,
};

/** 薬・石板・杖の見た目（冒険ごとに種類へ割り当てられる）の絵 */
const LOOK_SPRITES: Readonly<Record<ItemLook, number>> = {
  "gray-flask": 113,
  "green-flask": 114,
  "red-flask": 115,
  "blue-flask": 116,
  "gray-vial": 125,
  "green-vial": 126,
  "red-vial": 127,
  "blue-vial": 128,
  tomb: 64,
  tablet: 65,
  "violet-staff": 129,
  "crooked-staff": 130,
};

/** Tiny Dungeon の画像（16px のマスが 12 列×11 行） */
const SPRITE_SHEET = { cols: 12, rows: 11 } as const;

/** 絵の並んだ画像の、どの絵を貼るかを UV のずらしと倍率にする（three の Texture の offset・repeat） */
export type SpriteUvView = {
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

/**
 * 持ち物の画面。selected・verb は選んでいる持ち物の位置と、使うときの動詞。
 * nameable は選んでいる持ち物に名前を付けられるか、labeling は名前を入力しているところか、
 * note は今付けている名前
 */
export type InventoryView = {
  title: string;
  names: string[];
  equipped: boolean[];
  selected: number | undefined;
  verb: string | undefined;
  nameable: boolean;
  labeling: boolean;
  note: string;
};

/** HUD・盤面に重ねるログ・ボタンの出し分け・パッドの向き・持ち物の画面 */
export type DungeonView = {
  hud: HudView;
  log: LogView;
  /** 足元。階段なら「降りる」、道具なら「拾う」を出す */
  spot: "stairs" | "item" | "none";
  /** 冒険が終わった（パッドを押せなくする） */
  over: boolean;
  facing: Dir;
  inventory: InventoryView;
};

/** 持ち物を、持ち物の画面に出す形にする。選んでいる位置に持ち物がなければ何も選んでいない */
export const transformInventory = (
  summary: GameSummary,
  options: { selected?: number; labeling?: boolean },
): InventoryView => {
  const { inventory, inventoryLimit } = summary;
  const chosen =
    options.selected === undefined ? undefined : inventory[options.selected];
  const nameable = chosen?.nameable ?? false;
  return {
    title: `持ち物 ${inventory.length} / ${inventoryLimit}`,
    names: inventory.map((i) => i.name),
    equipped: inventory.map((i) => i.equipped),
    selected: chosen ? options.selected : undefined,
    verb: chosen?.verb,
    nameable,
    labeling: nameable && (options.labeling ?? false),
    note: chosen?.note ?? "",
  };
};

/** core がまとめた値（summarizeGame）を、HUD・ログ・ボタン・持ち物の画面に出す形に分ける。ログは直近の数行だけ */
export const transformDungeon = (
  summary: GameSummary,
  options: { selected?: number; labeling?: boolean },
): DungeonView => {
  const { inventory: _items, inventoryLimit: _limit, ...rest } = summary;
  const { status, onStairs, underfoot, facing, conditions, log, ...hud } = rest;
  return {
    hud,
    log: { conditions, log: log.slice(-LOG_LINES) },
    spot: onStairs ? "stairs" : underfoot ? "item" : "none",
    over: status !== "playing",
    facing,
    inventory: transformInventory(summary, options),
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
 * キャラクターか道具の絵が Tiny Dungeon の何番目のマスか。
 * 敵・道具・罠の種類か薬・石板・杖の見た目で引き、お金の山なら小箱、undefined ならプレイヤー
 */
export const transformSprite = (
  kind: EnemyKind | ItemKind | ItemLook | TrapKind | GoldPile | undefined,
): number => {
  if (kind === undefined) return PLAYER_SPRITE;
  if (typeof kind === "object") return GOLD_SPRITE;
  if (TRAP_KINDS.includes(kind as TrapKind)) return TRAP_SPRITE;
  if (kind in ENEMY_SPRITES) return ENEMY_SPRITES[kind as EnemyKind];
  if (kind in LOOK_SPRITES) return LOOK_SPRITES[kind as ItemLook];
  return ITEM_SPRITES[kind as ItemKind];
};

/**
 * 敵・道具の種類か薬・石板の見た目、お金の山（undefined ならプレイヤー）の絵の UV。
 * three の UV は左下が原点なので、行は下から数え直す
 */
export const transformSpriteUv = (
  kind: EnemyKind | ItemKind | ItemLook | TrapKind | GoldPile | undefined,
): SpriteUvView => {
  const index = transformSprite(kind);
  return {
    offsetX: (index % SPRITE_SHEET.cols) / SPRITE_SHEET.cols,
    offsetY:
      1 - (Math.floor(index / SPRITE_SHEET.cols) + 1) / SPRITE_SHEET.rows,
    repeatX: 1 / SPRITE_SHEET.cols,
    repeatY: 1 / SPRITE_SHEET.rows,
  };
};
