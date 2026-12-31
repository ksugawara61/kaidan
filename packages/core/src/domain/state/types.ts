import type { BossState } from "./boss.ts";
import type { GearKind, MaterialKind, Materials } from "./material.ts";

export type Pos = { readonly x: number; readonly y: number };

export type Tile = "wall" | "floor" | "stairs";

/** 8 方向。斜めは縦と横をつないで書く */
export type Dir =
  | "up"
  | "down"
  | "left"
  | "right"
  | "up-left"
  | "up-right"
  | "down-left"
  | "down-right";

/** 部屋の範囲（壁を含まない床の矩形） */
export type RoomRect = Pos & { readonly w: number; readonly h: number };

export type FloorMap = {
  readonly width: number;
  readonly height: number;
  /** y * width + x の 1 次元配列 */
  readonly tiles: readonly Tile[];
};

export type EnemyKind =
  | "rat"
  | "goblin"
  | "orc"
  | "bat"
  | "jelly"
  | "thief"
  | "rustbug"
  | "mage"
  | "wraith"
  | "sleeper"
  | "brute"
  | "berserker"
  | "sorcerer"
  | "knight"
  | "shopkeeper"
  | "horned-beast"
  | "ash-dragon";

/** 状態異常。名前・続くターン数は domain/condition に書く */
export type Condition = "sleep" | "confused" | "slow" | "fast" | "sealed";

/** かかっている状態異常と、残りのターン数 */
export type Conditions = Partial<Record<Condition, number>>;

export type Actor = {
  readonly id: number;
  readonly pos: Pos;
  readonly hp: number;
  readonly maxHp: number;
  readonly atk: number;
  readonly def: number;
  /** かかっている状態異常。なければ省く */
  readonly conditions?: Conditions;
};

export type Enemy = Actor & {
  readonly kind: EnemyKind;
  /** 行動のためにためた力。毎ターン速さの分だけたまり、2 たまるごとに 1 回動く（domain/enemy） */
  readonly energy: number;
  /** 盗んで持っている道具。倒すと落とす */
  readonly carrying?: Item;
  /** 持っているお金。倒すと落とす */
  readonly gold?: number;
};

/** 道具の種類。名前と効き目は domain/item の表に書く */
export type ItemKind =
  | "bread"
  | "big-bread"
  | "potion-heal"
  | "potion-life"
  | "potion-strength"
  | "potion-poison"
  | "potion-sleep"
  | "potion-confuse"
  | "potion-haste"
  | "tablet-blast"
  | "tablet-map"
  | "tablet-identify"
  | "tablet-hunger"
  | "tablet-sleep"
  | "staff-sleep"
  | "staff-slow"
  | "staff-seal"
  | "staff-knock"
  | "staff-bolt"
  | "arrow"
  | "dagger"
  | "sword"
  | "axe"
  | "wood-shield"
  | "iron-shield"
  | "whetstone"
  | GearKind;

export type Item = {
  readonly id: number;
  readonly kind: ItemKind;
  /** 束の本数（矢）か、残りの回数（杖）。どちらでもない道具は 1 */
  readonly count: number;
  /**
   * 武器・盾の強さの増減。使って傷むと 1 ずつ下がり（-1 など）、砥石で研ぐと 0 に戻る。
   * 下がるのは元の強さの半分まで（domain/wear）。ほかの道具は 0
   */
  readonly plus: number;
  /** 武器は当てた、盾は受けた回数。決まった回数たまると plus が 1 下がって 0 に戻る。なければ 0 */
  readonly wear?: number;
  /** 店で拾ってまだ払っていない値段（ゴールド） */
  readonly unpaid?: number;
};

/** 薬・石板・杖の見た目。look はアプリが絵を選ぶための鍵 */
export type ItemLook =
  | "red-flask"
  | "green-flask"
  | "blue-flask"
  | "gray-flask"
  | "red-vial"
  | "green-vial"
  | "blue-vial"
  | "gray-vial"
  | "tablet"
  | "tomb"
  | "violet-staff"
  | "crooked-staff";

export type Appearance = { readonly name: string; readonly look: ItemLook };

/** 冒険ごとに決まる、薬・石板の見た目と、分かった種類・付けた名前 */
export type Knowledge = {
  readonly appearances: Readonly<Partial<Record<ItemKind, Appearance>>>;
  /** 使うか鑑定して、本当の名前が分かった種類 */
  readonly identified: readonly ItemKind[];
  /** プレイヤーが付けた名前（「たぶん回復」など） */
  readonly notes: Readonly<Partial<Record<ItemKind, string>>>;
};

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
 * この階の店。room は rooms の位置、keeper は店主の敵 id、angry は払わずに出たか店主を殴った。
 * mat は部屋の中に敷いた 3 × 3 の風呂敷で、売り物はここにだけ並び、ここに置いた物だけを買い取る
 */
export type Shop = Readonly<
  Record<"room" | "keeper", number> & { angry: boolean; mat: RoomRect }
>;

/**
 * 店主の確認。払っていない物か売るために置いた物があるまま、風呂敷の外へ dir の方向に歩こうとした。
 * answer 行動で答えるまで歩かない（ほかの行動をすると確認は取り下げる）
 */
export type ShopPrompt = { readonly dir: Dir };

/** 装備している持ち物の id（weapon・shield） */
export type Equipment = Readonly<Partial<Record<"weapon" | "shield", number>>>;

/** 罠の種類。名前と効き目は domain/trap・rules/trap に書く */
export type TrapKind = "pit" | "poison" | "warp" | "hunger" | "rust" | "sleep";

/** 床に仕掛けられた罠。found になるまでプレイヤーには見えない */
export type Trap = {
  readonly pos: Pos;
  readonly kind: TrapKind;
  readonly found: boolean;
};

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

export type GameState = {
  /** 18 で道中の床に素材が落ちるようになった（materialPiles）。開発中は古い版のセーブを読まない（domain/save） */
  readonly version: 18;
  readonly seed: number;
  /** 入ったダンジョン。最下階の大部屋でボスを倒すと冒険をやり遂げる */
  readonly dungeon: Dungeon;
  /** 職業。冒険のあいだ変わらない */
  readonly job: Job;
  /** 乱数の内部状態。step のたびに進む */
  readonly rngState: number;
  readonly depth: number;
  readonly turn: number;
  readonly map: FloorMap;
  readonly player: Actor;
  /** プレイヤーの向き。最後に動いた・攻撃した・向き直った方向 */
  readonly facing: Dir;
  /** プレイヤーのレベル。1 から始まる */
  readonly level: number;
  /** 今のレベルになってからためた経験値 */
  readonly xp: number;
  readonly enemies: readonly Enemy[];
  /** 床に落ちている道具 */
  readonly items: readonly FloorItem[];
  /** この階の罠 */
  readonly traps: readonly Trap[];
  /** この階の部屋。部屋の中にいると部屋全体が見え、通路では周り 1 マスだけ見える */
  readonly rooms: readonly RoomRect[];
  /** 持っているお金（ゴールド） */
  readonly gold: number;
  /** この冒険で集めた素材。持ち物の枠は使わず、冒険が終わると持ち帰る（倒れたら半分） */
  readonly materials: Materials;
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
  /** 持ち物。並びは拾った順 */
  readonly inventory: readonly Item[];
  readonly equipment: Equipment;
  readonly knowledge: Knowledge;
  /** 満腹度。10 ターンごとに 1 減り、0 になると毎ターン体力が減る */
  readonly fullness: number;
  readonly maxFullness: number;
  /** 一度でも見えたマス（1 次元、map.tiles と同じ並び） */
  readonly explored: readonly boolean[];
  /** 今見えているマス */
  readonly visible: readonly boolean[];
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
