import type {
  Catalog,
  Dungeon,
  DungeonSummary,
  Job,
  JobSummary,
  MaterialKind,
  RunRecord,
} from "@kaidan/core";

/**
 * ダンジョンを選ぶ画面。dungeons はダンジョン、names は名前、lines は深さと説明、
 * headings はその行の前に立てる級の見出し（級の最初の行だけ、ほかは空）。どれも同じ並び
 */
export type DungeonsView = {
  dungeons: Dungeon[];
  names: string[];
  lines: string[];
  headings: string[];
};

/** ダンジョンの並び（級の易しい順）を、級の見出しで区切った選ぶ画面のボタンにする */
export const transformDungeons = (
  dungeons: readonly DungeonSummary[],
): DungeonsView => ({
  dungeons: dungeons.map((d) => d.dungeon),
  names: dungeons.map((d) => d.name),
  lines: dungeons.map((d) => `地下 ${d.depth} 階\n${d.description}`),
  headings: dungeons.map((d, i) =>
    d.tier === dungeons[i - 1]?.tier ? "" : d.tier,
  ),
});

/** 記録のダンジョンと職業の名前（「灰の深淵・剣士」）。職業が入る前の記録は剣士、ダンジョンが入る前の記録は灰の深淵 */
export const transformRunName = (
  record: RunRecord,
  catalog: Catalog,
): string => {
  const dungeon = record.dungeon ?? "deep";
  const place = catalog.dungeons.find((d) => d.dungeon === dungeon)?.name;
  return `${place ?? ""}・${transformJobName(record, catalog.jobs)}`;
};

/** 職業を選ぶ画面。jobs は姿の絵を選ぶ職業、names は職業の名前、lines はその説明と覚える技（同じ並び） */
export type JobsView = { jobs: Job[]; names: string[]; lines: string[] };

/** 職業の並びを、選ぶ画面のボタンにする */
export const transformJobs = (jobs: readonly JobSummary[]): JobsView => ({
  jobs: jobs.map((j) => j.job),
  names: jobs.map((j) => j.name),
  lines: jobs.map((j) =>
    j.skills.length > 0
      ? `${j.description}\n技: ${j.skills.join("・")}`
      : j.description,
  ),
});

/** 記録の職業の名前。職業が入る前の記録は剣士 */
export const transformJobName = (
  record: RunRecord,
  jobs: readonly JobSummary[],
): string =>
  jobs.find((j) => j.job === (record.job ?? "swordsman"))?.name ?? "";

/** 記録の一覧。lines は 1 冒険ごとの説明、seeds は同じダンジョンに入るためのシード（同じ並び） */
export type RecordsView = { lines: string[]; seeds: number[] };

/** 冒険の記録を、新しい順の一覧の行にする */
export const transformRecords = (
  records: readonly RunRecord[],
  catalog: Catalog,
): RecordsView => ({
  lines: records.map((r) => {
    const at = new Date(r.endedAt);
    const date = `${at.getMonth() + 1}/${at.getDate()}`;
    const end = r.status === "cleared" ? "討伐" : `${r.cause ?? "罠"}に倒れた`;
    return `${date}　${transformRunName(r, catalog)}・地下 ${r.depth} 階・${end}・Lv ${r.level}・${r.turn} ターン`;
  }),
  seeds: records.map((r) => r.seed),
});

/** 冒険が終わったときの結果の画面。title は「討伐！」（最下階のボスを倒した）か「力尽きた」 */
export type ResultView = { title: string; lines: string[] };

/** 終わった冒険の記録を、結果の画面の行にする */
export const transformResult = (
  record: RunRecord,
  catalog: Catalog,
): ResultView => ({
  title: record.status === "cleared" ? "討伐！" : "力尽きた",
  lines: [
    `${transformRunName(record, catalog)}・地下 ${record.depth} 階・Lv ${record.level}・${record.turn} ターン`,
    ...(record.cause ? [`${record.cause}に倒れた`] : []),
    `所持金 ${record.gold} G`,
    `持ち物: ${record.items.length > 0 ? record.items.join("、") : "なし"}`,
    transformHaul(record, catalog),
  ],
});

/** 結果の画面の、持ち帰った素材の行。倒れたら半分になったことも書く */
export const transformHaul = (record: RunRecord, catalog: Catalog): string => {
  const kinds = Object.keys(catalog.materials) as MaterialKind[];
  const names = kinds.flatMap((kind) => {
    const n = record.materials?.[kind] ?? 0;
    return n > 0 ? [`${catalog.materials[kind].name} ×${n}`] : [];
  });
  const half = record.status === "dead" ? "（倒れたので半分）" : "";
  return `持ち帰った素材${half}: ${names.length > 0 ? names.join("、") : "なし"}`;
};
