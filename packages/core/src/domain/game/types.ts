import type { EnemyKind } from "./shared/actor/types.ts";
import type { Dungeon } from "./shared/dungeon/types.ts";
import type { Pos } from "./shared/grid/types.ts";
import type { Job } from "./shared/job/types.ts";
import type { Bag } from "./sub-domains/bag/types.ts";
import type { Floor } from "./sub-domains/floor/types.ts";
import type { Hero } from "./sub-domains/hero/types.ts";
import type { Knowledge } from "./sub-domains/knowledge/types.ts";

export type { Actor, EnemyKind } from "./shared/actor/types.ts";
export type { Bag, Equipment } from "./sub-domains/bag/types.ts";
export type { Condition, Conditions } from "./shared/condition/types.ts";
export type { Dungeon } from "./shared/dungeon/types.ts";
export type {
  Floor,
  FloorItem,
  GoldPile,
  MaterialPile,
} from "./sub-domains/floor/types.ts";
export type {
  Dir,
  FloorMap,
  Pos,
  RoomRect,
  Tile,
} from "./shared/grid/types.ts";
export type { Hero } from "./sub-domains/hero/types.ts";
export type { Item, ItemKind } from "./shared/item/types.ts";
export type { Job, SkillKind } from "./shared/job/types.ts";
export type {
  Appearance,
  ItemLook,
  StaffLook,
  Knowledge,
} from "./sub-domains/knowledge/types.ts";

/** cleared は最下階のボスを倒して冒険をやり遂げた */
export type Status = "playing" | "dead" | "cleared";

/** ゲームの状態。子の領域の状態は、その領域の型のまま項目に入れて持つ（bag は domain/bag、hero は domain/hero、floor は domain/floor） */
export type GameState = {
  /** 22 で武器・盾を持ち物から装備の枠に移した（21 で floor、19 で bag、20 で hero）。開発中は古い版のセーブを読まない（domain/game/save.ts） */
  readonly version: 22;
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
    }
  /**
   * 砥石で研いでいる 1 手。count 手目（total 手のうち）。
   * result が stopped なら途中で手が止まり、done なら研ぎ終えた（どちらもその手の最後に並ぶ）
   */
  | {
      readonly type: "sharpen";
      readonly count: number;
      readonly total: number;
      readonly result?: "stopped" | "done";
    }
  /**
   * 区切り。ここまでに起きたことは、state（その時点の盤面。events は空）の上で見せ終えてから次へ進む。
   * プレイヤーの行動のあと敵の手番に入る前と、敵が 1 体攻撃し終えるたびに置く（その間に何も起きていなければ置かない）
   */
  | { readonly type: "pause"; readonly state: GameState };
