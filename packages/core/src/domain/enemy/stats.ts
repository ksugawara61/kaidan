import type { EnemyKind } from "../state/types.ts";

/** 速さ。ふつうは 1 ターンに 1 回、速いと 2 回、遅いと 2 ターンに 1 回動く */
export type Speed = "slow" | "normal" | "fast";

/**
 * 特技。split: 傷つくと分裂する。steal: 殴る代わりに道具を盗んで遠くへ逃げる。
 * rust: 殴ると装備が錆びる。magic: 離れた一直線上から魔法を撃つ。
 * drain: 殴るとレベルを下げることがある。dormant: 眠っていて、隣に来ると起きる。
 * shop: 店主。怒らせるまで動かない（rules/shop）。
 * 封印されると使えない
 */
export type Ability =
  | "split"
  | "steal"
  | "rust"
  | "magic"
  | "drain"
  | "dormant"
  | "shop";

export type EnemyStats = {
  readonly name: string;
  readonly hp: number;
  readonly atk: number;
  readonly def: number;
  /** 地下 1 階で倒したときの経験値 */
  readonly xp: number;
  /** この深さから出る */
  readonly minDepth: number;
  readonly speed: Speed;
  readonly ability?: Ability;
};

export const ENEMY_STATS: Readonly<Record<EnemyKind, EnemyStats>> = {
  rat: {
    name: "ネズミ",
    hp: 3,
    atk: 2,
    def: 0,
    xp: 2,
    minDepth: 1,
    speed: "normal",
  },
  goblin: {
    name: "ゴブリン",
    hp: 6,
    atk: 3,
    def: 1,
    xp: 4,
    minDepth: 1,
    speed: "normal",
  },
  /** 弱いが 1 ターンに 2 回動く。逃げても追いつかれる */
  bat: {
    name: "コウモリ",
    hp: 4,
    atk: 2,
    def: 0,
    xp: 5,
    minDepth: 2,
    speed: "fast",
  },
  orc: {
    name: "オーク",
    hp: 12,
    atk: 5,
    def: 2,
    xp: 9,
    minDepth: 3,
    speed: "normal",
  },
  /** 傷つくと分裂する。眠らせるか、強い一撃で倒す */
  jelly: {
    name: "ゼリー",
    hp: 8,
    atk: 3,
    def: 0,
    xp: 6,
    minDepth: 2,
    speed: "normal",
    ability: "split",
  },
  /** 道具を盗んで逃げる。眠りの杖・鈍足の杖で止める */
  thief: {
    name: "こそ泥",
    hp: 7,
    atk: 2,
    def: 1,
    xp: 8,
    minDepth: 2,
    speed: "normal",
    ability: "steal",
  },
  /** 殴られると装備が錆びる。遅いので離れて矢・杖で倒す */
  rustbug: {
    name: "サビムシ",
    hp: 9,
    atk: 3,
    def: 1,
    xp: 7,
    minDepth: 3,
    speed: "slow",
    ability: "rust",
  },
  /** 離れた所から魔法を撃つ。角に隠れて近づくか、封印の杖で止める */
  mage: {
    name: "影の術師",
    hp: 8,
    atk: 4,
    def: 1,
    xp: 10,
    minDepth: 4,
    speed: "normal",
    ability: "magic",
  },
  /** 眠っていて、隣に来ると起きる。強いので起こさずに通り過ぎる */
  sleeper: {
    name: "眠り蜘蛛",
    hp: 16,
    atk: 7,
    def: 2,
    xp: 15,
    minDepth: 4,
    speed: "normal",
    ability: "dormant",
  },
  /** 殴るとレベルを下げることがある。封印の杖で止める */
  wraith: {
    name: "吸い取り霊",
    hp: 11,
    atk: 4,
    def: 2,
    xp: 12,
    minDepth: 5,
    speed: "normal",
    ability: "drain",
  },
  /** 店主。怒らせると強く速い（自然には出ない） */
  shopkeeper: {
    name: "店主",
    hp: 80,
    atk: 14,
    def: 6,
    xp: 0,
    minDepth: 999,
    speed: "fast",
    ability: "shop",
  },
};
