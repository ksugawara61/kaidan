import type { Job, JobSummary, RunRecord } from "@kaidan/core";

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
  jobs: readonly JobSummary[],
): RecordsView => ({
  lines: records.map((r) => {
    const at = new Date(r.endedAt);
    const date = `${at.getMonth() + 1}/${at.getDate()}`;
    const end = r.status === "cleared" ? "踏破" : `${r.cause ?? "罠"}に倒れた`;
    return `${date}　${transformJobName(r, jobs)}・地下 ${r.depth} 階・${end}・Lv ${r.level}・${r.turn} ターン`;
  }),
  seeds: records.map((r) => r.seed),
});

/** 冒険が終わったときの結果の画面。title は「踏破！」か「力尽きた」 */
export type ResultView = { title: string; lines: string[] };

/** 終わった冒険の記録を、結果の画面の行にする */
export const transformResult = (
  record: RunRecord,
  jobs: readonly JobSummary[],
): ResultView => ({
  title: record.status === "cleared" ? "踏破！" : "力尽きた",
  lines: [
    `${transformJobName(record, jobs)}・地下 ${record.depth} 階・Lv ${record.level}・${record.turn} ターン`,
    ...(record.cause ? [`${record.cause}に倒れた`] : []),
    `所持金 ${record.gold} G`,
    `持ち物: ${record.items.length > 0 ? record.items.join("、") : "なし"}`,
  ],
});
