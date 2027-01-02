import type { Dir, SkillKind } from "./types.ts";

/** 店主の確認への答え。払う（売る）・風呂敷に戻る・払わずに出る */
export type ShopAnswer = "pay" | "back" | "leave";

/** プレイヤーの 1 手。step（game/rules/turn/index.ts）に渡す */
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
  /** 持ち物を種類ごとに並べ替える。手番を使わない */
  | { readonly type: "sort" }
  /** 周り 8 マスの罠を探す */
  | { readonly type: "search" }
  /** 職業の技を使う。覚えていない・満腹度か体力が足りないときは使えず、手番も使わない */
  | { readonly type: "skill"; readonly skill: SkillKind }
  /** 店主の確認に答える。確認が出ていなければ何もしない */
  | { readonly type: "answer"; readonly choice: ShopAnswer }
  | { readonly type: "descend" };
