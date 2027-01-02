import type { EnemyKind } from "#game/shared/actor/types.ts";
import type { BossMove } from "#shared/gear/types.ts";
import type { Materials } from "#shared/material/types.ts";
import type { BossState } from "./types.ts";

/**
 * ボスの壊せる部位。move はその部位を使う大技で、その大技を外した隙に部位がむき出しになる。
 * 隙のあいだに与えた痛手が toughness に届くと壊れ、その大技の強さが weakened %（ボスの攻撃力に対して）に下がり、
 * bonus の素材が余分に手に入る
 */
export type PartDef = {
  readonly name: string;
  /** HUD に出す、壊したあとの印（「角折れ」） */
  readonly brokenLabel: string;
  readonly move: BossMove;
  readonly toughness: number;
  readonly weakened: number;
  readonly bonus: Materials;
  /** 壊したときの記録の 1 行 */
  readonly message: string;
};

export const BOSS_PARTS: Readonly<Partial<Record<EnemyKind, PartDef>>> = {
  /** 突進を外して壁に角が刺さった隙に殴る。突進は 200% → 130% */
  "horned-beast": {
    name: "角",
    brokenLabel: "角折れ",
    move: "charge",
    toughness: 20,
    weakened: 130,
    bonus: { "rock-horn": 2 },
    message: "岩角の獣の角が折れた！",
  },
  /** 飛びかかりを外してよろけた隙に殴る。飛びかかりは 180% → 110% */
  "moss-toad": {
    name: "後ろ脚",
    brokenLabel: "脚折れ",
    move: "pounce",
    toughness: 24,
    weakened: 110,
    bonus: { "toad-web": 1 },
    message: "苔の大蛙の後ろ脚をくじいた！",
  },
  /** 突進を外して壁に牙を打ちつけた隙に殴る。突進は 200% → 130% */
  "frost-wolf": {
    name: "氷の牙",
    brokenLabel: "牙折れ",
    move: "charge",
    toughness: 40,
    weakened: 130,
    bonus: { "ice-fang": 1 },
    message: "霜の大狼の氷の牙が砕けた！",
  },
  /** なぎ払いを外して尾が伸びきった隙に殴る。なぎ払いは 150% → 100% */
  "ash-dragon": {
    name: "尾",
    brokenLabel: "尾切れ",
    move: "sweep",
    toughness: 60,
    weakened: 100,
    bonus: { "ash-scale": 2 },
    message: "灰の竜の尾を切り落とした！",
  },
};

/**
 * ボスに dmg の痛手を与えたときの部位の傷み。部位を使う大技の隙（stunned）のあいだだけ傷み、
 * 届けば壊れる。broke は今の痛手で壊れたときの部位
 */
export const wearPart = (
  fight: BossState,
  kind: EnemyKind,
  dmg: number,
): { fight: BossState; broke?: PartDef } => {
  const part = BOSS_PARTS[kind];
  const open = fight.stunned > 0 && fight.exposed === part?.move;
  if (!part || fight.broken || !open) return { fight };
  const wear = (fight.wear ?? 0) + dmg;
  if (wear < part.toughness) return { fight: { ...fight, wear } };
  return { fight: { ...fight, wear, broken: true }, broke: part };
};

/** 大技の強さ（%）。その大技を使う部位を壊していれば弱まった強さ */
export const movePower = (
  fight: BossState | undefined,
  kind: EnemyKind,
  move: BossMove,
  power: number,
): number => {
  const part = BOSS_PARTS[kind];
  return fight?.broken && part?.move === move ? part.weakened : power;
};

/** HUD に出す、壊した部位の印（「角折れ」）。壊していなければ空文字 */
export const brokenLabel = (
  fight: BossState | undefined,
  kind: EnemyKind,
): string => (fight?.broken ? (BOSS_PARTS[kind]?.brokenLabel ?? "") : "");
