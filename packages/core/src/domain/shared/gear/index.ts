import type { GearKind, Loadout, Materials } from "../material/types.ts";
import type { BossMove } from "./types.ts";

/**
 * 工房の装備。slot は武器か盾、power は攻撃・防御の上乗せ、recipe は作るのに使う素材、effect は画面に出す効果の説明。
 * 効果の中身: breaker は隙のできたボスへの攻撃が breaker % 増える、fire は攻撃が当たると fire の炎で追い打ちする、
 * slows は当てると slows % で相手を鈍足にする、afflicted は眠り・鈍足・封印の相手への攻撃が afflicted % 増える、
 * guards はその大技の痛手を半分にする
 */
export type GearDef = {
  readonly name: string;
  readonly slot: "weapon" | "shield";
  readonly power: number;
  readonly recipe: Materials;
  readonly effect: string;
  readonly breaker?: number;
  readonly fire?: number;
  readonly slows?: number;
  readonly afflicted?: number;
  readonly guards?: BossMove;
};

/** 工房の画面の並び */
export const GEARS: readonly GearKind[] = [
  "horn-sword",
  "horn-shield",
  "moss-sword",
  "moss-shield",
  "frost-sword",
  "frost-shield",
  "ash-sword",
  "ash-shield",
];

export const GEAR_DEFS: Readonly<Record<GearKind, GearDef>> = {
  "horn-sword": {
    name: "岩角の剣",
    slot: "weapon",
    power: 4,
    recipe: { "rock-horn": 2, bone: 2 },
    effect: "隙のできたボスに 1.5 倍の痛手",
    breaker: 50,
  },
  "horn-shield": {
    name: "岩角の盾",
    slot: "shield",
    power: 4,
    recipe: { "beast-hide": 2, scrap: 2 },
    effect: "突進の痛手を半分に",
    guards: "charge",
  },
  "moss-sword": {
    name: "苔の剣",
    slot: "weapon",
    power: 4,
    recipe: { "toad-web": 1, "moss-hide": 1, scrap: 2 },
    effect: "当てるとときどき相手を鈍足に",
    slows: 25,
  },
  "moss-shield": {
    name: "苔の盾",
    slot: "shield",
    power: 4,
    recipe: { "moss-hide": 2, bone: 1 },
    effect: "飛びかかりの痛手を半分に",
    guards: "pounce",
  },
  "frost-sword": {
    name: "霜狼の剣",
    slot: "weapon",
    power: 5,
    recipe: { "ice-fang": 1, "frost-pelt": 1, scrap: 3 },
    effect: "眠り・鈍足・封印の相手に 1.5 倍の痛手",
    afflicted: 50,
  },
  "frost-shield": {
    name: "霜狼の盾",
    slot: "shield",
    power: 5,
    recipe: { "frost-pelt": 2, scrap: 2, bone: 1 },
    effect: "氷柱落としの痛手を半分に",
    guards: "icicles",
  },
  "ash-sword": {
    name: "灰竜の剣",
    slot: "weapon",
    power: 7,
    recipe: { "ash-fang": 1, "ash-scale": 1, scrap: 4 },
    effect: "当たると炎で 2 の追い打ち",
    fire: 2,
  },
  "ash-shield": {
    name: "灰竜の盾",
    slot: "shield",
    power: 7,
    recipe: { "ash-scale": 2, "beast-hide": 2, bone: 3 },
    effect: "火の息の痛手を半分に",
    guards: "breath",
  },
};

/** 工房の装備か */
export const isGearKind = (kind: string): kind is GearKind => kind in GEAR_DEFS;

/** 持ち込みの武器・盾が、その枠に合う装備だけになっているか（合わなければその枠を外す） */
export const fitLoadout = (loadout: Loadout): Loadout =>
  Object.fromEntries(
    (["weapon", "shield"] as const).flatMap((slot) => {
      const kind = loadout[slot];
      return kind && GEAR_DEFS[kind]?.slot === slot ? [[slot, kind]] : [];
    }),
  );
