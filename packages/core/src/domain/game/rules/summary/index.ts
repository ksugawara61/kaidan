import { conditionNames } from "#game/shared/condition/index.ts";
import { DUNGEON_DEFS, goalDepth } from "#game/shared/dungeon/index.ts";
import { tileAt } from "#game/shared/grid/index.ts";
import { ITEM_DEFS, type ItemCategory } from "#game/shared/item/defs.ts";
import { INVENTORY_LIMIT } from "#game/shared/item/index.ts";
import {
  JOB_DEFS,
  learnedSkills,
  SKILL_DEFS,
  skillCost,
} from "#game/shared/job/index.ts";
import { equippedItems, slotOf } from "#game/sub-domains/bag/index.ts";
import { wearLeft } from "#game/sub-domains/bag/sub-domains/wear/index.ts";
import type { GearSlot } from "#game/sub-domains/bag/types.ts";
import {
  type BossSummary,
  summarizeBoss,
} from "#game/sub-domains/floor/sub-domains/boss/rules/index.ts";
import {
  isUnpaid,
  owedOf,
  salesOf,
} from "#game/sub-domains/floor/sub-domains/shop/rules/index.ts";
import { xpToNext } from "#game/sub-domains/hero/sub-domains/level/index.ts";
import {
  describeItem,
  type ItemSummary,
} from "#game/sub-domains/knowledge/index.ts";
import type {
  Dir,
  GameState,
  Item,
  ItemKind,
  Job,
  Knowledge,
  SkillKind,
  Status,
} from "#game/types.ts";
import { armed } from "../combat/index.ts";
import { underfoot } from "../inventory/index.ts";

/** 技の画面の 1 行。pays は満腹度か体力のどちらで払うか、usable は足りていて今使える */
export type SkillSummary = {
  readonly kind: SkillKind;
  readonly name: string;
  readonly pays: "fullness" | "hp";
  /** 今払う量（体力で払う技は最大体力の割合から出した量） */
  readonly cost: number;
  readonly description: string;
  readonly usable: boolean;
};

/**
 * 店主の確認（風呂敷の外へ出ようとした）。owed は払っていない物の代金、sales は置いた物の買い取り値、
 * canPay は持っているお金と買い取り値で払えるか
 */
export type CheckoutSummary = {
  readonly owed: number;
  readonly sales: number;
  readonly canPay: boolean;
};

/**
 * 攻撃のボタンの上に置くショートカットの中身。矢は 1 本ずつの道具でなく種類で、技は種類で覚える
 * （次の冒険でも同じ枠が使えるように）。枠の並びと保存はアプリが持つ
 */
export type Shortcut =
  | { readonly type: "arrow"; readonly kind: ItemKind }
  | { readonly type: "skill"; readonly skill: SkillKind };

/**
 * 矢の種類ごとの残り。持っていなくても種類ごとに 1 行あり（count 0・item なし）、ショートカットに登録できる。
 * item は撃つときに使う持ち物の id、usable は今撃てる（持っていて、払っていない）
 */
export type ArrowSummary = {
  readonly kind: ItemKind;
  readonly name: string;
  readonly count: number;
  readonly item: number | undefined;
  readonly usable: boolean;
};

/**
 * 装備の欄の 1 つ（武器か盾）。name は元の名前、power は傷んで下がった分を引いた今の強さ、basePower は元の強さ。
 * left は元の半分まで下がりきるまでに使える回数、total は傷んでいないときの回数（傷まない物はどちらも 0）
 */
export type GearSummary = {
  readonly slot: GearSlot;
  readonly name: string;
  readonly power: number;
  readonly basePower: number;
  readonly left: number;
  readonly total: number;
};

/** 画面（HUD・ボタン・持ち物）に出すための、状態から導いた値 */
export type GameSummary = {
  readonly job: Job;
  /** 職業の名前 */
  readonly jobName: string;
  /** 覚えている技（覚えた順）。技のない職業は空 */
  readonly skills: readonly SkillSummary[];
  /** 矢の種類ごとの残り（ショートカットに出す） */
  readonly arrows: readonly ArrowSummary[];
  /** 入ったダンジョンの名前 */
  readonly dungeonName: string;
  readonly depth: number;
  /** ボスのいる最下階の深さ */
  readonly goalDepth: number;
  /** 最下階なら、ボスの名前と体力（HUD に出す）。倒したあとと、ほかの階では undefined */
  readonly boss: BossSummary | undefined;
  readonly turn: number;
  readonly hp: number;
  readonly maxHp: number;
  readonly level: number;
  /** 今のレベルになってからためた経験値と、次のレベルに要る経験値 */
  readonly xp: number;
  readonly nextXp: number;
  /** 装備の上乗せを足した攻撃力・防御力 */
  readonly atk: number;
  readonly def: number;
  readonly fullness: number;
  readonly maxFullness: number;
  /** 持っているお金（ゴールド） */
  readonly gold: number;
  /** プレイヤーにかかっている状態異常の名前 */
  readonly conditions: readonly string[];
  readonly log: readonly string[];
  readonly status: Status;
  readonly facing: Dir;
  readonly onStairs: boolean;
  /**
   * 足元の道具（「拾う」の出し分けと、持ち物の画面の足元の行）。店の売り物は値段を添え、
   * 拾わないと使えない砥石（と、持ち物にならない武器・盾）は verb が空。名前は拾ってから付ける（nameable は false）
   */
  readonly underfoot: ItemSummary | undefined;
  /** 持ち物（道具だけ）。装備は数に入らない */
  readonly inventory: readonly ItemSummary[];
  readonly inventoryLimit: number;
  /** 装備している武器・盾（この並び）。持ち物とは別の枠 */
  readonly equipment: readonly GearSummary[];
  /** 店主が確認しているところなら、その代金と買い取り値（答えるまで歩けない） */
  readonly checkout: CheckoutSummary | undefined;
};

/** 店主の確認を、代金・買い取り値・払えるかにまとめる */
const summarizeCheckout = (state: GameState): CheckoutSummary | undefined => {
  if (!state.floor.prompt) return undefined;
  const owed = owedOf(state);
  const sales = salesOf(state);
  return { owed, sales, canPay: state.bag.gold + sales >= owed };
};

/** 持ち物の 1 つを、見える名前・使うときの動詞にまとめる */
export const summarizeItem = (item: Item, knowledge: Knowledge): ItemSummary =>
  describeItem(item, knowledge);

/** 装備している武器・盾を、今の強さと傷みの残りにまとめる（傷む速さは職業で決まる） */
const summarizeEquipment = (state: GameState): GearSummary[] =>
  equippedItems(state.bag.equipment).map((item) => {
    const { name, power } = ITEM_DEFS[item.kind];
    return {
      slot: slotOf(item),
      name,
      power: power + item.plus,
      basePower: power,
      ...wearLeft(item, JOB_DEFS[state.job].wearEvery),
    };
  });

/** 拾ってからでないと使えない分類（武器・盾は装備、砥石は研ぐ） */
const HELD_ONLY: readonly ItemCategory[] = ["weapon", "shield", "tool"];

/** 足元の道具を、持ち物の画面の 1 行にまとめる */
const summarizeUnderfoot = (state: GameState): ItemSummary | undefined => {
  const here = underfoot(state);
  if (!here) return undefined;
  const summary = summarizeItem(here.item, state.knowledge);
  const { category } = ITEM_DEFS[here.item.kind];
  return {
    ...summary,
    name:
      here.price === undefined
        ? summary.name
        : `${summary.name}（${here.price} G）`,
    verb: HELD_ONLY.includes(category) ? "" : summary.verb,
    nameable: false,
  };
};

/** 覚えている技を、技の画面の行にする */
const summarizeSkills = (state: GameState): SkillSummary[] =>
  learnedSkills(state.job, state.hero.level).map((kind) => {
    const { name, pays, description } = SKILL_DEFS[kind];
    // 体力で払う技は、今の最大体力から割った量
    const cost = skillCost(kind, state.hero.player.maxHp);
    // 体力で払う技は、払ったあとに 1 以上残るときだけ使える
    const usable =
      pays === "hp" ? state.hero.player.hp > cost : state.hero.fullness >= cost;
    return { kind, name, pays, cost, description, usable };
  });

/** 矢の種類 */
const ARROW_KINDS = (Object.keys(ITEM_DEFS) as ItemKind[]).filter(
  (kind) => ITEM_DEFS[kind].category === "arrow",
);

/** 矢の種類ごとに、持っている束の本数と撃てるかをまとめる（束は種類ごとに 1 つ） */
const summarizeArrows = (state: GameState): ArrowSummary[] =>
  ARROW_KINDS.map((kind) => {
    const bundle = state.bag.inventory.find((i) => i.kind === kind);
    return {
      kind,
      name: ITEM_DEFS[kind].name,
      count: bundle?.count ?? 0,
      item: bundle?.id,
      usable: bundle !== undefined && !isUnpaid(state, bundle.id),
    };
  });

/** 状態から画面に出す値をまとめる */
export const summarizeGame = (state: GameState): GameSummary => {
  const { player } = state.hero;
  const { atk, def } = armed(state);
  return {
    job: state.job,
    jobName: JOB_DEFS[state.job].name,
    skills: summarizeSkills(state),
    arrows: summarizeArrows(state),
    dungeonName: DUNGEON_DEFS[state.dungeon].name,
    depth: state.depth,
    goalDepth: goalDepth(state.dungeon),
    boss: summarizeBoss(state),
    turn: state.turn,
    hp: player.hp,
    maxHp: player.maxHp,
    level: state.hero.level,
    xp: state.hero.xp,
    nextXp: xpToNext(state.hero.level),
    atk,
    def,
    fullness: state.hero.fullness,
    maxFullness: state.hero.maxFullness,
    gold: state.bag.gold,
    conditions: conditionNames(player),
    log: state.log,
    status: state.status,
    facing: state.hero.facing,
    onStairs: tileAt(state.floor.map, player.pos) === "stairs",
    underfoot: summarizeUnderfoot(state),
    inventory: state.bag.inventory.map((i) =>
      summarizeItem(i, state.knowledge),
    ),
    inventoryLimit: INVENTORY_LIMIT,
    equipment: summarizeEquipment(state),
    checkout: summarizeCheckout(state),
  };
};
