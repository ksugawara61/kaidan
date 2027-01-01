import type { MaterialKind } from "../../../shared/material/types.ts";
import type { FloorMap, Pos, RoomRect } from "../../shared/grid/types.ts";
import type { Item } from "../../shared/item/types.ts";
import type { BossState } from "./sub-domains/boss/types.ts";
import type { Enemy } from "./sub-domains/enemy/types.ts";
import type { Shop, ShopPrompt } from "./sub-domains/shop/types.ts";
import type { Trap } from "./sub-domains/trap/types.ts";

/** 床に落ちている道具。1 マスに 1 つまで */
export type FloorItem = {
  readonly pos: Pos;
  readonly item: Item;
  /** 店の売り物ならその値段（ゴールド） */
  readonly price?: number;
  /** 売るために店に置いた自分の物なら、店を出るときに受け取る買い取り値（ゴールド） */
  readonly selling?: number;
};

/** 床に落ちているお金 */
export type GoldPile = { readonly pos: Pos; readonly amount: number };

/** 道中の床に落ちている素材。踏むと 1 つ拾う（持ち物の枠は使わない） */
export type MaterialPile = { readonly pos: Pos; readonly kind: MaterialKind };

/**
 * 今いる階。地形・敵・床の物・店・ボス・視界で、階を降りるとまるごと作り直す。
 * ゲームの状態（domain/game の GameState）は floor の項目にこの型を入れて持つ
 */
export type Floor = {
  readonly map: FloorMap;
  readonly enemies: readonly Enemy[];
  /** 床に落ちている道具 */
  readonly items: readonly FloorItem[];
  /** この階の罠 */
  readonly traps: readonly Trap[];
  /** この階の部屋。部屋の中にいると部屋全体が見え、通路では周り 1 マスだけ見える */
  readonly rooms: readonly RoomRect[];
  /** この階に落ちているお金 */
  readonly goldPiles: readonly GoldPile[];
  /** この階の床に落ちている素材 */
  readonly materialPiles: readonly MaterialPile[];
  /** この階の店 */
  readonly shop?: Shop;
  /** 最下階のボスの大技の予告・隙・怒り。ほかの階にはない */
  readonly boss?: BossState;
  /** 店主が確認しているところ（答えるまで歩かない） */
  readonly prompt?: ShopPrompt;
  /** まだ入っていないモンスターハウスの部屋（rooms の位置）。入ると敵が起きて消える */
  readonly monsterHouse?: number;
  /** 一度でも見えたマス（1 次元、map.tiles と同じ並び） */
  readonly explored: readonly boolean[];
  /** 今見えているマス */
  readonly visible: readonly boolean[];
};
