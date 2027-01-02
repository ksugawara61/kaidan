import type { BossSize, HuntReport, RunRecord } from "@kaidan/core";

/**
 * 討伐レポートに出すもの。boss は絵を選ぶボスの種類、height・weight は「3.21 m」「6,412 kg」の形（回っている途中は
 * 入れ替えた数字）、badge は金の印（「最大記録を更新！」「初討伐！」、まだ出さないかどちらでもなければ空）、
 * lines は何回目の討伐と前の最大
 */
export type HuntView = {
  boss: HuntReport["boss"];
  name: string;
  height: string;
  weight: string;
  badge: string;
  lines: string[];
};

/** 大きさを文字にしたもの。height は「3.21 m」、weight は「6,412 kg」の形 */
export type SizeView = { height: string; weight: string };

/**
 * 大きさを「3.21 m」「6,412 kg」の形にする。tick を渡すと回っている途中の数字にする：
 * 数字だけを、tick（回し始めてからのコマ）と桁の位置で決まる数字に入れ替える
 * （「.」「,」と単位はそのまま。桁の数も変えないので、止まったときに文字の幅が揺れない）
 */
export const transformSize = (
  size: BossSize,
  options: { tick?: number } = {},
): SizeView => {
  const roll = (text: string) => {
    const { tick } = options;
    if (tick === undefined) return text;
    let i = 0;
    return text.replace(/\d/g, (d) => {
      i += 1;
      return String((Number(d) * 7 + tick * 3 + i * 5) % 10);
    });
  };
  const kg = String(size.weight).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return {
    height: roll(`${(size.height / 100).toFixed(2)} m`),
    weight: roll(`${kg} kg`),
  };
};

/**
 * 討伐レポートを、画面に出す文字にする。stage は演出の進み（1: 判を押す、2: 身長と体重を回す、3: 身長が止まる、
 * 4: 体重が止まる、5: 金の印を出す）、tick は数字を回し始めてからのコマ
 */
export const transformHunt = (
  report: HuntReport,
  { stage, tick }: { stage: number; tick: number },
): HuntView => {
  const exact = transformSize(report.size);
  const rolled = transformSize(report.size, { tick });
  const { previous } = report;
  const badge = report.best
    ? "最大記録を更新！"
    : report.first
      ? "初討伐！"
      : "";
  const before = previous && transformSize(previous);
  return {
    boss: report.boss,
    name: report.name,
    height: stage >= 3 ? exact.height : rolled.height,
    weight: stage >= 4 ? exact.weight : rolled.weight,
    badge: stage >= 5 ? badge : "",
    // 初めての討伐は金の印が言うので、回数は 2 回目から出す
    lines: [
      ...(report.first ? [] : [`${report.kills} 回目の討伐`]),
      ...(before ? [`これまでの最大 ${before.height}・${before.weight}`] : []),
    ],
  };
};

/**
 * 結果を隠して待つか。ボスを倒した冒険で、図鑑に足し終える（settled）までだけ待つ。
 * 足し終えていれば、レポートがなくても（図鑑の読み書きに失敗した・ボスを倒していない）待たずに結果を出す
 */
export const transformWaiting = (
  record: RunRecord | undefined,
  { settled }: { settled: boolean },
): boolean => record?.status === "cleared" && !settled;
