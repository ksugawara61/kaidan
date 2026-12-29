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
  | "shopkeeper";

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

/** cleared は目標の階の階段を降りて冒険をやり遂げた */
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
  | "tablet-purify"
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
  | "iron-shield";

export type Item = {
  readonly id: number;
  readonly kind: ItemKind;
  /** 束の本数（矢）か、残りの回数（杖）。どちらでもない道具は 1 */
  readonly count: number;
  /** 武器・盾の強さの上乗せ（+1 など）。ほかの道具は 0 */
  readonly plus: number;
  /** 武器・盾が呪われている（装備すると外せない） */
  readonly cursed?: boolean;
  /** 武器・盾の +値と呪いが分かっている（装備するか鑑定すると分かる） */
  readonly known?: boolean;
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
  /** 武器・盾の呪いが、装備や鑑定の前から分かる（僧侶） */
  readonly seesCurses?: boolean;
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

/** この階の店。room は rooms の位置、keeper は店主の敵 id、angry は払わずに出たか店主を殴った */
export type Shop = Readonly<
  Record<"room" | "keeper", number> & { angry: boolean }
>;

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

export type GameState = {
  /** 12 で職業（job）が入った。開発中は古い版のセーブを読まない（domain/save） */
  readonly version: 12;
  readonly seed: number;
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
  /** この階に落ちているお金 */
  readonly goldPiles: readonly GoldPile[];
  /** この階の店 */
  readonly shop?: Shop;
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

export type Action =
  | { readonly type: "move"; readonly dir: Dir }
  /** 手番を使わずに向きだけ変える */
  | { readonly type: "face"; readonly dir: Dir }
  | { readonly type: "wait" }
  /** その場で向いている方向（dir があればその方向）を攻撃する。敵がいなくても手番を使う */
  | { readonly type: "attack"; readonly dir?: Dir }
  /** 持ち物か足元の道具を使う。食べる・飲む・読む・装備する（外す）・矢を撃つ。足元の武器・盾は装備できない */
  | { readonly type: "use"; readonly item: number }
  /** 持ち物か足元の道具を向いている方向へ投げる */
  | { readonly type: "throw"; readonly item: number }
  /** 持ち物を足元に置く */
  | { readonly type: "drop"; readonly item: number }
  /** 持ち物を足元の道具と入れ替える（持ち物を置き、足元の道具を拾う） */
  | { readonly type: "swap"; readonly item: number }
  /** 足元の道具を拾う（店の売り物は歩いて乗っても拾わないので、これで拾う） */
  | { readonly type: "pickup" }
  /** 持ち物の種類に名前を付ける（空にすると消す）。手番を使わない */
  | { readonly type: "label"; readonly item: number; readonly text: string }
  /** 周り 8 マスの罠を探す */
  | { readonly type: "search" }
  /** 職業の技を使う。覚えていない・満腹度か体力が足りないときは使えず、手番も使わない */
  | { readonly type: "skill"; readonly skill: SkillKind }
  | { readonly type: "descend" };
