import type { GameSummary, ItemSummary } from "@kaidan/core";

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
 * 持ち物の画面。足元に道具があれば一覧の先頭に「足元：」の行として出す。
 * ids は行ごとの道具の id、selected は選んでいる行の位置
 */
export type InventoryView = ChosenView & {
  title: string;
  ids: number[];
  names: string[];
  equipped: boolean[];
  selected: number | undefined;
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
  const { inventory, inventoryLimit, underfoot } = summary;
  const rows = underfoot ? [underfoot, ...inventory] : inventory;
  const chosen = rows[options.selected ?? -1];
  const place = !underfoot ? "drop" : chosen === underfoot ? "pickup" : "swap";
  return {
    title: `持ち物 ${inventory.length} / ${inventoryLimit}`,
    ids: rows.map((i) => i.id),
    names: rows.map((i) => (i === underfoot ? `足元：${i.name}` : i.name)),
    equipped: rows.map((i) => i.equipped),
    selected: chosen ? options.selected : undefined,
    ...transformChosen(chosen, { labeling: options.labeling ?? false, place }),
  };
};
