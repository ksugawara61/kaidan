import type { Bag } from "../bag/types.ts";
import type { EnemyKind } from "../enemy/types.ts";
import type { Floor } from "../floor/types.ts";
import type { Pos } from "../grid/types.ts";
import type { Hero } from "../hero/types.ts";
import type { Knowledge } from "../knowledge/types.ts";

export type { Actor } from "../actor/types.ts";
export type { Bag, Equipment } from "../bag/types.ts";
export type { Condition, Conditions } from "../condition/types.ts";
export type { Enemy, EnemyKind } from "../enemy/types.ts";
export type {
  Floor,
  FloorItem,
  GoldPile,
  MaterialPile,
} from "../floor/types.ts";
export type { Dir, FloorMap, Pos, RoomRect, Tile } from "../grid/types.ts";
export type { Hero } from "../hero/types.ts";
export type { Item, ItemKind } from "../item/types.ts";
export type { Appearance, ItemLook, Knowledge } from "../knowledge/types.ts";
export type { Shop, ShopPrompt } from "../shop/types.ts";
export type { Trap, TrapKind } from "../trap/types.ts";

/** cleared は最下階のボスを倒して冒険をやり遂げた */
export type Status = "playing" | "dead" | "cleared";

/** 職業。冒険を始めるときに選び、途中では変えない。能力と技は domain/job の表に書く */
export type Job = "swordsman" | "warrior" | "mage" | "priest";

/** 職業の技。満腹度か体力を使う。名前・覚えるレベル・払うものは domain/job の表に書く */
export type SkillKind =
  | "fireball"
  | "gust"
  | "lull"
  | "thunder"
  | "pray"
  | "smash"
  | "sweep"
  | "roar";

/** ダンジョン。冒険を始めるときに選ぶ。深さと最下階のボスは domain/dungeon の表に書く */
export type Dungeon = "shallow" | "deep";

/** ゲームの状態。子の領域の状態は、その領域の型のまま項目に入れて持つ（bag は domain/bag、hero は domain/hero、floor は domain/floor） */
export type GameState = {
  /** 21 で今いる階を floor の中に入れた（19 で bag、20 で hero）。開発中は古い版のセーブを読まない（domain/save） */
  readonly version: 21;
  readonly seed: number;
  /** 入ったダンジョン。最下階の大部屋でボスを倒すと冒険をやり遂げる */
  readonly dungeon: Dungeon;
  /** 職業。冒険のあいだ変わらない */
  readonly job: Job;
  /** 乱数の内部状態。step のたびに進む */
  readonly rngState: number;
  readonly depth: number;
  readonly turn: number;
  readonly knowledge: Knowledge;
  /** 持ち歩いている物（持ち物・装備・お金・素材） */
  readonly bag: Bag;
  /** プレイヤーその人（体・向き・レベル・満腹度） */
  readonly hero: Hero;
  /** 今いる階（地形・敵・床の物・店・ボス・視界） */
  readonly floor: Floor;
  readonly log: readonly string[];
  /**
   * この手で起きたこと。1 手の途中でたまり、step が取り出して空に戻す（step の外では空）。
   * 画面の演出は状態の差から推し量らず、これから組み立てる
   */
  readonly events: readonly GameEvent[];
  readonly status: Status;
  readonly nextId: number;
};

/**
 * 1 手のあいだに起きたこと。id はキャラクターの id（プレイヤーは player.id）。
 * 位置はそのことが起きたときの位置
 */
export type GameEvent =
  /** 隣への攻撃（盗みも含む）。target がなければ空を切った */
  | {
      readonly type: "attack";
      readonly attacker: number;
      readonly from: Pos;
      readonly to: Pos;
      readonly target?: number;
    }
  /** 体力が減った（攻撃・魔法・罠・毒・空腹）。amount は実際に減った分 */
  | {
      readonly type: "damage";
      readonly target: number;
      readonly pos: Pos;
      readonly amount: number;
    }
  /** 敵が倒れた */
  | {
      readonly type: "defeat";
      readonly target: number;
      readonly kind: EnemyKind;
      readonly pos: Pos;
    };
