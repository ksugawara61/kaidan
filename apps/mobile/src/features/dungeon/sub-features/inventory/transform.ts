import type { GameSummary, GearSummary, ItemSummary } from "@kaidan/core";

/**
 * 選んでいる物のボタンと名前の入力欄。verb は使うときの動詞（空なら使えない）、
 * nameable は名前を付けられるか、labeling は名前を入力しているところか、note は今付けている名前。
 * place は 3 つ目のボタンで、持ち物は置く（足元に道具があれば交換）、足元の道具は拾う
 */
export type ChosenView = {
  verb: string | undefined;
  nameable: boolean;
  labeling: boolean;
  note: string;
  place: "drop" | "swap" | "pickup";
};

/**
 * 装備の欄の 1 行（武器か盾）。power は「攻 3 / 4」（今の強さ / 元の強さ）、ratio は傷みのバーの残り（0〜1）、
 * tone はバーの色（半分より多ければ good、4 分の 1 より多ければ warn、それ以下は danger）。
 * note は「あと 10 / 30 回」、下がりきったら「下がりきった」、傷まない物は「傷まない」。spent は下がりきった
 */
export type GearView = {
  label: string;
  name: string;
  power: string;
  ratio: number;
  tone: "good" | "warn" | "danger";
  note: string;
  spent: boolean;
};

/**
 * 持ち物の画面。上に装備の欄（gear）、下に道具の一覧。足元に道具があれば一覧の先頭に「足元：」の行として出す。
 * ids は行ごとの道具の id、selected は選んでいる行の位置。sortable は並べ替えのボタンを出すか（持ち物が 2 つ以上）
 */
export type InventoryView = ChosenView & {
  title: string;
  sortable: boolean;
  gear: GearView[];
  ids: number[];
  names: string[];
  selected: number | undefined;
};

/** 装備の枠の見出しと、強さの前に付ける字 */
const SLOT_LABELS = {
  weapon: { label: "武器", stat: "攻" },
  shield: { label: "盾", stat: "防" },
} as const;

/**
 * 装備の 1 つを、装備の欄と HUD の傷みの印に出す形にする。傷まない物（total 0）は満タンのまま。
 * 残りは下がりきるまでに使える回数なので、強さが下がる段の途中でも少しずつ減る
 */
export const transformGear = (gear: GearSummary): GearView => {
  const { label, stat } = SLOT_LABELS[gear.slot];
  const durable = gear.total === 0;
  const ratio = durable ? 1 : gear.left / gear.total;
  const spent = !durable && gear.left === 0;
  return {
    label,
    name: gear.name,
    power: `${stat} ${gear.power} / ${gear.basePower}`,
    ratio,
    tone: ratio > 1 / 2 ? "good" : ratio > 1 / 4 ? "warn" : "danger",
    note: durable
      ? "傷まない"
      : spent
        ? "下がりきった"
        : `あと ${gear.left} / ${gear.total} 回`,
    spent,
  };
};

/** 選んでいる物（持ち物か足元の道具）を、ボタンと名前の入力欄に出す形にする */
export const transformChosen = (
  chosen: ItemSummary | undefined,
  options: { labeling: boolean; place: "drop" | "swap" | "pickup" },
): ChosenView => {
  const nameable = chosen?.nameable ?? false;
  return {
    verb: chosen?.verb,
    nameable,
    labeling: nameable && options.labeling,
    note: chosen?.note ?? "",
    place: options.place,
  };
};

/**
 * 持ち物を、持ち物の画面に出す形にする。足元に道具があれば先頭の行にする。
 * 選んでいる位置に行がなければ何も選んでいない
 */
export const transformInventory = (
  summary: GameSummary,
  options: { selected?: number; labeling?: boolean },
): InventoryView => {
  const { inventory, inventoryLimit, underfoot, equipment } = summary;
  const rows = underfoot ? [underfoot, ...inventory] : inventory;
  const chosen = rows[options.selected ?? -1];
  const place = !underfoot ? "drop" : chosen === underfoot ? "pickup" : "swap";
  return {
    title: `持ち物 ${inventory.length} / ${inventoryLimit}`,
    sortable: inventory.length > 1,
    gear: equipment.map(transformGear),
    ids: rows.map((i) => i.id),
    names: rows.map((i) => (i === underfoot ? `足元：${i.name}` : i.name)),
    selected: chosen ? options.selected : undefined,
    ...transformChosen(chosen, { labeling: options.labeling ?? false, place }),
  };
};
