import type { EnemyKind } from "#game/shared/actor/types.ts";
import type { Dungeon } from "#game/shared/dungeon/types.ts";
import type { BossMove } from "#shared/gear/types.ts";
import type { BossState, Resisted } from "./types.ts";

export type BossMoveDef = {
  readonly name: string;
  /** 予告してから放つまでに、ボスが動く回数（その間にプレイヤーが動ける手数） */
  readonly windup: number;
  /** 当たったときの強さ（ボスの攻撃力に対する %） */
  readonly power: number;
  /** 外したときにボスが動けない手数（隙） */
  readonly stun: number;
  /** 予告したときの記録の 1 行（{name} はボスの名前） */
  readonly warn: string;
  /** 外したときの記録の 1 行 */
  readonly miss: string;
  /**
   * 予告を見てすぐ動けばよけられるときだけ予告する（壁ぎわや隅、ボスの体でふさがれて
   * 赤い床の外へ出られないなら出さない）
   */
  readonly fair?: boolean;
};

export const BOSS_MOVES: Readonly<Record<BossMove, BossMoveDef>> = {
  /** 正面へまっすぐ 2 マス幅で、壁までぶつかっていく。外すと壁に激突して長く止まる */
  charge: {
    name: "突進",
    windup: 1,
    power: 200,
    stun: 2,
    warn: "{name}が身を低くして構えた！",
    miss: "{name}は壁に激突した！",
  },
  /** 2 × 2 の周り 1 マスをすべて払う。隙は 2 手（離れてよけたあと、近づき直して殴れる） */
  sweep: {
    name: "なぎ払い",
    windup: 1,
    power: 150,
    stun: 2,
    warn: "{name}が尾を大きく振りかぶった！",
    miss: "{name}の尾は空を切った。",
  },
  /** 前へ扇形に 4 マス先まで焼く。溜めが長い */
  breath: {
    name: "火の息",
    windup: 2,
    power: 180,
    stun: 1,
    warn: "{name}が大きく息を吸い込んだ！",
    miss: "{name}の炎は届かなかった。",
  },
  /**
   * 予告したときのプレイヤーの周り 3 × 3 へ跳んで着地する。溜めは 2 手で、2 歩離れればよけられる。
   * 外すと着地でよろけて隙ができる
   */
  pounce: {
    name: "飛びかかり",
    windup: 2,
    power: 180,
    stun: 2,
    warn: "{name}が後ろ脚をたわめた！",
    miss: "{name}は着地でよろけた！",
    fair: true,
  },
  /**
   * プレイヤーのいるマスから 2 マス以内を市松模様に凍らせ、次の手で氷柱が落ちる。
   * 縦か横に 1 歩動けばよけられ、斜めに動くと当たる。隙はできない
   */
  icicles: {
    name: "氷柱落とし",
    windup: 1,
    power: 150,
    stun: 0,
    warn: "{name}が天井へ吠えた！ 頭上の氷柱がきしむ",
    miss: "氷柱は床で砕けた。",
    fair: true,
  },
};

/** ボスごとに使う大技 */
export const BOSS_KITS: Readonly<
  Partial<Record<EnemyKind, readonly BossMove[]>>
> = {
  "horned-beast": ["charge"],
  "moss-toad": ["pounce"],
  "frost-wolf": ["charge", "icicles"],
  "ash-dragon": ["sweep", "breath"],
};

/**
 * 大技の出し方。届くところにプレイヤーがいれば chance % で予告し、放ったあとは cooldown 回動くまで出さない。
 * 怒る（体力が半分を切る）と、出しやすく間も短くなる
 */
export const BOSS_TEMPO = {
  calm: { chance: 40, cooldown: 3 },
  enraged: { chance: 70, cooldown: 1 },
} as const;

/** 眠り・鈍足がボスに効く手数。かけるたびに次の段へ進み、尽きると効かない */
export const BOSS_RESIST: Readonly<Record<Resisted, readonly number[]>> = {
  sleep: [3, 2, 1],
  slow: [6, 4, 2],
};

/** 封印がボスに効く手数（大技を止める） */
export const BOSS_SEAL_TURNS = 6;

/**
 * 魔法（火の玉・雷・杖）がボスに通る割合（%）。ふつうの敵には全部通る。
 * 灰の竜は火を吐く竜で魔法に強い（育った魔法使いが離れて撃つだけで勝てないように）
 */
export const BOSS_MAGIC_PERCENT: Readonly<Partial<Record<EnemyKind, number>>> =
  {
    "horned-beast": 50,
    "moss-toad": 40,
    "frost-wolf": 20,
    "ash-dragon": 30,
  };

/**
 * ボスの大部屋で祈ったときに戻る体力の割合（ふだんの祈りの %）。道中の祈りは変えない。
 * 僧侶が祈り続けるだけでボスに勝てないように。灰の竜との戦いは長いので、岩角の獣ほどは下げない
 */
export const BOSS_PRAY_PERCENT: Readonly<Record<Dungeon, number>> = {
  shallow: 15,
  moss: 15,
  frost: 25,
  deep: 40,
};

/** 最下階に降りたときのボスの戦いの状態 */
export const freshBoss = (): BossState => ({
  stunned: 0,
  cooldown: 0,
  enraged: false,
  resisted: {},
});

/** かけた回数が count のとき、ボスに効く手数（0 なら効かない） */
export const resistedTurns = (condition: Resisted, count: number): number =>
  BOSS_RESIST[condition][count] ?? 0;

/** 魔法の強さ power のうち、その種類（kind）の敵に通る分。ボス（2 × 2）には BOSS_MAGIC_PERCENT だけ通る */
export const spellPower = (kind: EnemyKind, power: number): number => {
  const percent = BOSS_MAGIC_PERCENT[kind];
  return percent === undefined ? power : Math.ceil((power * percent) / 100);
};
