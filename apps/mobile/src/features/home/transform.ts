import type { RunRecord } from "@kaidan/core";

/** 記録の一覧。lines は 1 冒険ごとの説明、seeds は同じダンジョンに入るためのシード（同じ並び） */
export type RecordsView = { lines: string[]; seeds: number[] };

/** 冒険の記録を、新しい順の一覧の行にする */
export const transformRecords = (
  records: readonly RunRecord[],
): RecordsView => ({
  lines: records.map((r) => {
    const at = new Date(r.endedAt);
    const date = `${at.getMonth() + 1}/${at.getDate()}`;
    const end = r.status === "cleared" ? "踏破" : `${r.cause ?? "罠"}に倒れた`;
    return `${date}　地下 ${r.depth} 階・${end}・Lv ${r.level}・${r.turn} ターン`;
  }),
  seeds: records.map((r) => r.seed),
});

/** 冒険が終わったときの結果の画面。title は「踏破！」か「力尽きた」 */
export type ResultView = { title: string; lines: string[] };

/** 終わった冒険の記録を、結果の画面の行にする */
export const transformResult = (record: RunRecord): ResultView => ({
  title: record.status === "cleared" ? "踏破！" : "力尽きた",
  lines: [
    `地下 ${record.depth} 階・Lv ${record.level}・${record.turn} ターン`,
    ...(record.cause ? [`${record.cause}に倒れた`] : []),
    `所持金 ${record.gold} G`,
    `持ち物: ${record.items.length > 0 ? record.items.join("、") : "なし"}`,
  ],
});
