import type { WorkshopSummary } from "@kaidan/core";

/**
 * 工房の画面。materials は倉庫の素材（「岩角 ×2」）、names・stats・effects・recipes は装備ごとの名前・強さ・効果・作る素材、
 * buttons は装備ごとのボタンの文字（作る・持っていく・外す）、enabled はそのボタンを押せるか、chosen は持ち込み中か（どれも同じ並び）
 */
export type WorkshopView = {
  materials: string[];
  names: string[];
  stats: string[];
  effects: string[];
  recipes: string[];
  buttons: string[];
  enabled: boolean[];
  chosen: boolean[];
};

/** 倉庫の中身を工房の画面に出す形にする */
export const transformWorkshop = (summary: WorkshopSummary): WorkshopView => ({
  materials:
    summary.materials.length > 0
      ? summary.materials.map((m) => `${m.name} ×${m.count}`)
      : ["まだない（狩りで集めて持ち帰る）"],
  names: summary.gear.map((g) => g.name),
  stats: summary.gear.map(
    (g) => `${g.slot === "weapon" ? "攻撃" : "防御"} +${g.power}`,
  ),
  effects: summary.gear.map((g) => g.effect),
  recipes: summary.gear.map((g) => `素材: ${g.recipe}`),
  buttons: summary.gear.map((g) =>
    g.owned ? (g.chosen ? "外す" : "持っていく") : "作る",
  ),
  enabled: summary.gear.map((g) => g.owned || g.craftable),
  chosen: summary.gear.map((g) => g.chosen),
});
