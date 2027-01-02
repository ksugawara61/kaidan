import {
  loadBestiary as loadBestiaryOf,
  recordHunt as recordHuntOf,
  reportHunt as reportHuntOf,
  summarizeBestiary as summarizeBestiaryOf,
} from "./domain/bestiary/rules/index.ts";
import { armed as armedOf } from "./domain/game/rules/combat/index.ts";
import { recordRun as recordRunOf } from "./domain/game/rules/record/index.ts";
import {
  summarizeGame as summarizeGameOf,
  summarizeItem as summarizeItemOf,
} from "./domain/game/rules/summary/index.ts";
import { FOV_RADIUS as FOV_RADIUS_OF } from "./domain/game/rules/turn/descend.ts";
import {
  replay as replayOf,
  step as stepOf,
} from "./domain/game/rules/turn/index.ts";
import { newGame as newGameOf } from "./domain/game/rules/turn/start.ts";
import {
  deserialize as deserializeOf,
  serialize as serializeOf,
} from "./domain/game/save.ts";
/**
 * ゲームのロジックの入口。描画や端末の API には依存しない純粋な TS で、
 * アプリはここから import する。値の再 export は file-contract が報告するので、
 * `export const a = aOf` の形で公開する。
 */
import {
  DUNGEON_DEFS as DUNGEON_DEFS_OF,
  goalDepth as goalDepthOf,
  summarizeDungeons as summarizeDungeonsOf,
} from "./domain/game/shared/dungeon/index.ts";
import {
  index as indexOf,
  tileAt as tileAtOf,
} from "./domain/game/shared/grid/index.ts";
import { ITEM_DEFS as ITEM_DEFS_OF } from "./domain/game/shared/item/defs.ts";
import {
  INVENTORY_LIMIT as INVENTORY_LIMIT_OF,
  itemName as itemNameOf,
} from "./domain/game/shared/item/index.ts";
import {
  JOB_DEFS as JOB_DEFS_OF,
  JOBS as JOBS_OF,
  SKILL_DEFS as SKILL_DEFS_OF,
  summarizeJobs as summarizeJobsOf,
} from "./domain/game/shared/job/index.ts";
import {
  BOSS_SIZES as BOSS_SIZES_OF,
  bossSize as bossSizeOf,
} from "./domain/game/sub-domains/floor/sub-domains/boss/size.ts";
import {
  enemyAt as enemyAtOf,
  enemyCells as enemyCellsOf,
  enemySize as enemySizeOf,
} from "./domain/game/sub-domains/floor/sub-domains/enemy/footprint.ts";
import { ENEMY_STATS as ENEMY_STATS_OF } from "./domain/game/sub-domains/floor/sub-domains/enemy/stats.ts";
import { HUNGER as HUNGER_OF } from "./domain/game/sub-domains/hero/sub-domains/hunger/index.ts";
import { xpToNext as xpToNextOf } from "./domain/game/sub-domains/hero/sub-domains/level/index.ts";
import {
  displayName as displayNameOf,
  isIdentified as isIdentifiedOf,
} from "./domain/game/sub-domains/knowledge/index.ts";
import { GEAR_DEFS as GEAR_DEFS_OF } from "./domain/shared/gear/index.ts";
import {
  formatMaterials as formatMaterialsOf,
  MATERIAL_DEFS as MATERIAL_DEFS_OF,
  summarizeMaterials as summarizeMaterialsOf,
} from "./domain/shared/material/index.ts";
import {
  craftGear as craftGearOf,
  summarizeWorkshop as summarizeWorkshopOf,
  toggleGear as toggleGearOf,
} from "./domain/workshop/index.ts";
import {
  bankRun as bankRunOf,
  EMPTY_STASH as EMPTY_STASH_OF,
  parseStash as parseStashOf,
} from "./domain/workshop/sub-domains/stash/index.ts";
import { createGameStore as createGameStoreOf } from "./store/game/store.ts";

/** シードから新しいゲームを始める */
export const newGame = newGameOf;

/** 状態と行動から、次の状態とその手で起きたこと（events）を返す（reducer） */
export const step = stepOf;

/** 状態を 1 つ持ち、dispatch した行動を step に通して購読側に知らせる store を作る */
export const createGameStore = createGameStoreOf;

/** シードと行動列から状態を再現する */
export const replay = replayOf;

export const serialize = serializeOf;

export const deserialize = deserializeOf;

export const tileAt = tileAtOf;

/** 座標を map.tiles・visible・explored の添字にする */
export const tileIndex = indexOf;

export const ENEMY_STATS = ENEMY_STATS_OF;

/** そのレベルから次のレベルに上がるのに要る経験値 */
export const xpToNext = xpToNextOf;

export const FOV_RADIUS = FOV_RADIUS_OF;

/** 道具の名前・分類・強さの表 */
export const ITEM_DEFS = ITEM_DEFS_OF;

/** 道具の名前（矢は本数、武器・盾は +値付き） */
export const itemName = itemNameOf;

export const INVENTORY_LIMIT = INVENTORY_LIMIT_OF;

/** 持ち物の 1 つを、見える名前・使うときの動詞にまとめる */
export const summarizeItem = summarizeItemOf;

/** 薬・石板の種類の本当の名前が分かっているか（ほかの種類はいつも分かっている） */
export const isIdentified = isIdentifiedOf;

/** プレイヤーに見える道具の名前（分からない薬・石板は見た目の名前） */
export const displayName = displayNameOf;

/** 装備の上乗せを足したプレイヤー（攻撃力・防御力） */
export const armedPlayer = armedOf;

/** 状態から画面（HUD・ボタン・持ち物）に出す値をまとめる */
export const summarizeGame = summarizeGameOf;
export const recordRun = recordRunOf;

/** 職業の名前・説明・能力・覚える技の表 */
export const JOB_DEFS = JOB_DEFS_OF;

/** 職業を選ぶ画面の並び */
export const JOBS = JOBS_OF;

/** 技の名前・覚えるレベル・使う満腹度の表 */
export const SKILL_DEFS = SKILL_DEFS_OF;

/** 職業を選ぶ画面に出す、職業ごとの名前・説明・覚える技 */
export const summarizeJobs = summarizeJobsOf;

/** 満腹度の最大・減る間隔・警告のしきい値 */
export const HUNGER = HUNGER_OF;

/** ダンジョンの名前・最下階の深さ・ボスの表 */
export const DUNGEON_DEFS = DUNGEON_DEFS_OF;

/** ダンジョンを選ぶ画面の並び */
export const summarizeDungeons = summarizeDungeonsOf;

/** ダンジョンの最下階（ボスのいる大部屋）の深さ */
export const goalDepth = goalDepthOf;

/** p のマスを占めている敵（ボスは 2 × 2 のどのマスでも） */
export const enemyAt = enemyAtOf;

/** 敵が占めるマス（ボスは左上の pos から 2 × 2） */
export const enemyCells = enemyCellsOf;

/** 敵が占めるマスの一辺（ボスは 2） */
export const enemySize = enemySizeOf;

/** 素材の名前の表 */
export const MATERIAL_DEFS = MATERIAL_DEFS_OF;

/** 素材を、名前と数の並び（決まった順、0 は省く）にする */
export const summarizeMaterials = summarizeMaterialsOf;

/** 「岩角 ×2、獣の骨 ×1」の形の文（何もなければ空文字） */
export const formatMaterials = formatMaterialsOf;

/** 何も持ち帰っていない倉庫 */
export const EMPTY_STASH = EMPTY_STASH_OF;

/** 終わった冒険で持ち帰った素材を倉庫に足す（同じ冒険は二重に足さない） */
export const bankRun = bankRunOf;

/** 保存した倉庫の JSON を読む（壊れていれば空の倉庫） */
export const parseStash = parseStashOf;

/** 工房の装備の名前・強さ・作る素材・効果の表 */
export const GEAR_DEFS = GEAR_DEFS_OF;

/** 素材を使って工房の装備を作る（作れなければそのまま） */
export const craftGear = craftGearOf;

/** 作った装備を持ち込みにする・外す */
export const toggleGear = toggleGearOf;

/** 倉庫を工房の画面に出す形（素材と、作れる装備の並び）にする */
export const summarizeWorkshop = summarizeWorkshopOf;

/** ボスのふつうの大きさ（身長 cm・体重 kg）の表 */
export const BOSS_SIZES = BOSS_SIZES_OF;

/** 冒険のシードで決まる、倒したボスの大きさ（ゲームの乱数を引かず、強さにも効かない） */
export const bossSize = bossSizeOf;

/** 保存した討伐図鑑を読む（まだなければ冒険の記録から作る） */
export const loadBestiary = loadBestiaryOf;

/** 倒したボスの大きさを討伐図鑑に足す（同じ冒険は二重に数えない） */
export const recordHunt = recordHuntOf;

/** 終わった冒険の討伐レポート（大きさ・回数・最大記録の更新） */
export const reportHunt = reportHuntOf;

/** 討伐図鑑を画面に出す並び（倒していないボスは回数 0） */
export const summarizeBestiary = summarizeBestiaryOf;

export type {
  Actor,
  Bag,
  Floor,
  Hero,
  Dir,
  Dungeon,
  EnemyKind,
  Equipment,
  FloorItem,
  GoldPile,
  MaterialPile,
  FloorMap,
  GameState,
  GameEvent,
  Appearance,
  Condition,
  Item,
  ItemKind,
  ItemLook,
  StaffLook,
  Job,
  Knowledge,
  RoomRect,
  SkillKind,
  Pos,
  Status,
  Tile,
} from "./domain/game/types.ts";
export type { Enemy } from "./domain/game/sub-domains/floor/sub-domains/enemy/types.ts";
export type { Shop } from "./domain/game/sub-domains/floor/sub-domains/shop/types.ts";
export type {
  Trap,
  TrapKind,
} from "./domain/game/sub-domains/floor/sub-domains/trap/types.ts";
export type { Action, ShopAnswer } from "./domain/game/action.ts";
export type {
  GearKind,
  Loadout,
  MaterialKind,
  Materials,
} from "./domain/shared/material/types.ts";
export type { GearLine, WorkshopSummary } from "./domain/workshop/index.ts";
export type { MaterialLine } from "./domain/shared/material/index.ts";
export type { Stash } from "./domain/workshop/sub-domains/stash/index.ts";
export type { ItemSummary } from "./domain/game/sub-domains/knowledge/index.ts";
export type { JobSummary } from "./domain/game/shared/job/index.ts";
export type {
  Catalog,
  DungeonSummary,
} from "./domain/game/shared/dungeon/index.ts";
export type { BossSummary } from "./domain/game/sub-domains/floor/sub-domains/boss/rules/index.ts";
export type {
  ArrowSummary,
  CheckoutSummary,
  GameSummary,
  GearSummary,
  Shortcut,
  SkillSummary,
  StaffSummary,
} from "./domain/game/rules/summary/index.ts";
export type { Bestiary } from "./domain/bestiary/index.ts";
export type {
  BestiaryLine,
  HuntReport,
} from "./domain/bestiary/rules/index.ts";
export type {
  BossKind,
  BossSize,
} from "./domain/game/sub-domains/floor/sub-domains/boss/size.ts";
export type { RunRecord } from "./domain/game/rules/record/index.ts";
export type { StepResult } from "./domain/game/rules/turn/index.ts";
export type {
  GameStore,
  LastStep,
  StoreListener,
  StoreState,
} from "./store/game/store.ts";
