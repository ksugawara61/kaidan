import type { BestiaryLine, BossSize } from "@kaidan/core";

/**
 * 討伐図鑑の画面。bosses は絵を選ぶボスの種類、known は倒したことがあるか（ないボスは影と「？？？」）、
 * names はボスの名前、places はいるダンジョン、kills は倒した回数、largest・smallest は最大・最小の大きさ
 * （どれも同じ並び）。total は倒した種類の数（「2 / 4 種」）
 */
export type BestiaryView = {
  bosses: BestiaryLine["boss"][];
  known: boolean[];
  names: string[];
  places: string[];
  kills: string[];
  largest: string[];
  smallest: string[];
  total: string;
};

/** 大きさを「3.21 m・612 kg」の形（体重は 3 桁ごとに区切る）にする */
export const transformSize = (size: BossSize): string => {
  const kg = String(size.weight).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${(size.height / 100).toFixed(2)} m・${kg} kg`;
};

/** 図鑑の並びを画面に出す形にする */
export const transformBestiary = (
  lines: readonly BestiaryLine[],
): BestiaryView => ({
  bosses: lines.map((l) => l.boss),
  known: lines.map((l) => l.kills > 0),
  names: lines.map((l) => (l.kills > 0 ? l.name : "？？？")),
  places: lines.map((l) => `${l.dungeon}の主`),
  kills: lines.map((l) =>
    l.kills > 0 ? `討伐 ${l.kills} 回` : "まだ倒していない",
  ),
  largest: lines.map((l) =>
    l.largest ? `最大 ${transformSize(l.largest)}` : "",
  ),
  smallest: lines.map((l) =>
    l.smallest ? `最小 ${transformSize(l.smallest)}` : "",
  ),
  total: `${lines.filter((l) => l.kills > 0).length} / ${lines.length} 種`,
});
