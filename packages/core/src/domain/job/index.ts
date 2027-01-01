import type { ItemKind } from "../item/types.ts";
import type { Job, SkillKind } from "./types.ts";

/**
 * レベルが 1 上がるたびの伸び。攻撃は 1 レベルあたり atk（0.5 なら 2 レベルで 1）伸び、
 * 防御は defEvery レベルごとに 1 伸びる
 */
export type Growth = {
  readonly maxHp: number;
  readonly atk: number;
  readonly defEvery: number;
};

export type JobDef = {
  readonly name: string;
  /** 職業を選ぶ画面に出す、得意と不得意の説明 */
  readonly description: string;
  /** Lv 1 の能力 */
  readonly base: {
    readonly hp: number;
    readonly atk: number;
    readonly def: number;
  };
  readonly growth: Growth;
  /** 覚える技。覚えるレベルは SKILL_DEFS に書く */
  readonly skills: readonly SkillKind[];
  /** 持って始める武器と盾。工房の装備を持ち込んだ枠は差し替える */
  readonly starter: { readonly weapon: ItemKind; readonly shield: ItemKind };
  /** 武器は当てた、盾は受けた回数がこれだけたまるごとに、強さが 1 下がる（domain/wear） */
  readonly wearEvery: number;
};

/** 武器・盾が 1 傷むまでに使う回数（僧侶はこの倍） */
const WEAR_EVERY = 15;

/** 剣士は今までの主人公そのままで、ほかの職業を調整する基準。戦士は剣士と別の職業で、体力で技を出す */
export const JOB_DEFS: Readonly<Record<Job, JobDef>> = {
  swordsman: {
    name: "剣士",
    description: "殴って進む。技はないが、体力と攻撃がよく伸びる",
    base: { hp: 20, atk: 4, def: 1 },
    growth: { maxHp: 4, atk: 1, defEvery: 2 },
    skills: [],
    starter: { weapon: "sword", shield: "wood-shield" },
    wearEvery: WEAR_EVERY,
  },
  warrior: {
    name: "戦士",
    description: "体力を削って技を出す。体力は多いが、守りが弱い",
    base: { hp: 24, atk: 4, def: 0 },
    growth: { maxHp: 6, atk: 1, defEvery: 2 },
    skills: ["smash", "sweep", "roar"],
    starter: { weapon: "axe", shield: "wood-shield" },
    wearEvery: WEAR_EVERY,
  },
  mage: {
    name: "魔法使い",
    description: "満腹度で呪文を唱える。体力が低く、殴る力も弱い",
    base: { hp: 14, atk: 3, def: 1 },
    growth: { maxHp: 3, atk: 0.5, defEvery: 2 },
    skills: ["fireball", "gust", "lull", "thunder"],
    starter: { weapon: "dagger", shield: "wood-shield" },
    wearEvery: WEAR_EVERY,
  },
  priest: {
    name: "僧侶",
    description: "祈って体力を戻し、装備も傷みにくい。攻撃の伸びが遅い",
    base: { hp: 20, atk: 4, def: 1 },
    growth: { maxHp: 4, atk: 0.75, defEvery: 2 },
    skills: ["pray"],
    starter: { weapon: "dagger", shield: "iron-shield" },
    // 祈りで装備を守るので、ほかの職業の倍まで傷まない
    wearEvery: WEAR_EVERY * 2,
  },
};

/** 職業を選ぶ画面の並び */
export const JOBS: readonly Job[] = ["swordsman", "warrior", "mage", "priest"];

export type SkillDef = {
  readonly name: string;
  /** 覚えるレベル */
  readonly level: number;
  /** 払うもの。満腹度（魔法使い・僧侶）か体力（戦士） */
  readonly pays: "fullness" | "hp";
  /** 使う満腹度。体力で払う技は最大体力に対する割合（%、切り上げ） */
  readonly cost: number;
  /** 技の画面に出す説明 */
  readonly description: string;
  /**
   * 強さ。火の玉・吹き飛ばし・雷はダメージ、祈るは最大体力に対する回復の割合（%）、
   * 渾身の一撃（攻撃力の 2 倍）・なぎ払い（攻撃力）はそこへの上乗せ。
   * レベルが 1 上がるごとに perLevel 足す
   */
  readonly power: number;
  readonly perLevel: number;
};

/** 数字は自動プレイ（packages/sim）で、どの職業も剣士と同じくらい踏破できるように合わせた目安。遊んで調整する前提 */
export const SKILL_DEFS: Readonly<Record<SkillKind, SkillDef>> = {
  fireball: {
    name: "火の玉",
    level: 1,
    pays: "fullness",
    cost: 4,
    description: "向いている方向の敵 1 体を焼く。レベルで強くなる",
    power: 5,
    perLevel: 3,
  },
  gust: {
    name: "吹き飛ばし",
    level: 3,
    pays: "fullness",
    cost: 8,
    description: "向いている方向の敵を遠くへ飛ばす",
    power: 5,
    perLevel: 1,
  },
  lull: {
    name: "眠り",
    level: 5,
    pays: "fullness",
    cost: 10,
    description: "向いている方向の敵 1 体を眠らせる",
    power: 0,
    perLevel: 0,
  },
  thunder: {
    name: "雷",
    level: 8,
    pays: "fullness",
    cost: 12,
    description: "見えている敵すべてに雷を落とす",
    power: 8,
    perLevel: 3,
  },
  pray: {
    name: "祈る",
    level: 1,
    pays: "fullness",
    cost: 10,
    description: "体力を最大の 4 割戻す（ボスの前では届きにくい）",
    power: 40,
    perLevel: 0,
  },
  smash: {
    name: "渾身の一撃",
    level: 1,
    pays: "hp",
    cost: 15,
    description: "向いている隣の敵を、ふだんの 2 倍の力で殴る",
    power: 0,
    perLevel: 0,
  },
  sweep: {
    name: "なぎ払い",
    level: 4,
    pays: "hp",
    cost: 15,
    description: "周りの敵すべてを殴る",
    power: 0,
    perLevel: 0,
  },
  roar: {
    name: "雄叫び",
    level: 7,
    pays: "hp",
    cost: 15,
    description: "見えている敵をひるませ、動きを鈍らせる",
    power: 0,
    perLevel: 0,
  },
};

/** level のときの技の強さ */
export const skillPower = (kind: SkillKind, level: number): number =>
  SKILL_DEFS[kind].power + SKILL_DEFS[kind].perLevel * level;

/**
 * 今払う満腹度か体力。体力で払う技は最大体力の割合なので、レベルが上がっても重さが変わらない
 */
export const skillCost = (kind: SkillKind, maxHp: number): number => {
  const { pays, cost } = SKILL_DEFS[kind];
  return pays === "hp" ? Math.ceil((maxHp * cost) / 100) : cost;
};

/** level までに覚えている技（覚える順） */
export const learnedSkills = (job: Job, level: number): SkillKind[] =>
  JOB_DEFS[job].skills.filter((s) => SKILL_DEFS[s].level <= level);

/** ちょうど level で覚える技 */
export const skillsLearnedAt = (job: Job, level: number): SkillKind[] =>
  JOB_DEFS[job].skills.filter((s) => SKILL_DEFS[s].level === level);

/** 職業を選ぶ画面の 1 行。skills は覚える技の名前と覚えるレベル */
export type JobSummary = {
  readonly job: Job;
  readonly name: string;
  readonly description: string;
  readonly skills: readonly string[];
};

/** 職業を選ぶ画面に出す並び */
export const summarizeJobs = (): JobSummary[] =>
  JOBS.map((job) => {
    const { name, description, skills } = JOB_DEFS[job];
    return {
      job,
      name,
      description,
      skills: skills.map(
        (s) => `${SKILL_DEFS[s].name}（Lv ${SKILL_DEFS[s].level}）`,
      ),
    };
  });
