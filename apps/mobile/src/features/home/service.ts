import type { RunRecord } from "@kaidan/core";
import { useCallback, useEffect, useState } from "react";
import { getRecordsData, setRecordsData } from "./datasources/records";
import { getResumeData } from "./datasources/resume";
import { transformRecords, transformResult } from "./transform";

export type Params = Record<string, never>;

/** タイトル・冒険・記録のどれを出しているか */
type Screen = "title" | "play" | "records";

/** 新しく入るダンジョンのシード。undefined なら続きから。nonce は同じシードでも入り直すため */
type Entry = { seed: number | undefined; nonce: number };

/** 記録は新しい順にこの数まで残す */
const RECORD_LIMIT = 50;

/** 画面の切り替えと冒険の記録を持つ */
export const useService = (_params: Params = {}) => {
  const [screen, setScreen] = useState<Screen>("title");
  const [entry, setEntry] = useState<Entry>({ seed: undefined, nonce: 0 });
  const [records, setRecords] = useState<RunRecord[]>([]);
  const [canContinue, setCanContinue] = useState(false);
  // いま終わった冒険（結果の画面を出す）
  const [finished, setFinished] = useState<RunRecord>();
  useEffect(() => {
    void getRecordsData().then(setRecords);
  }, []);
  // タイトルに戻るたびに、続きから遊べるかを見直す
  useEffect(() => {
    if (screen === "title") void getResumeData().then(setCanContinue);
  }, [screen]);
  const enter = useCallback((seed: number | undefined) => {
    setEntry((e) => ({ seed, nonce: e.nonce + 1 }));
    setFinished(undefined);
    setScreen("play");
  }, []);

  // 冒険の画面の effect が依存するので、毎回作り直さない
  const handleFinish = useCallback((record: RunRecord) => {
    setFinished(record);
    setRecords((rs) => {
      const next = [record, ...rs].slice(0, RECORD_LIMIT);
      void setRecordsData(next);
      return next;
    });
  }, []);

  return {
    screen,
    canContinue,
    entry,
    records: transformRecords(records),
    result: finished && transformResult(finished),
    handleStart: () => enter(Date.now()),
    handleContinue: () => enter(undefined),
    handleRecords: () => setScreen("records"),
    handleTitle: () => setScreen("title"),
    /** 記録の i 番目と同じダンジョンにもう一度入る */
    handleRetryRecord: (i: number) => enter(records[i]?.seed),
    /** いま終わった冒険と同じダンジョンにもう一度入る */
    handleRetry: () => enter(finished?.seed),
    /** 冒険が終わったら結果を出し、記録に足して保存する */
    handleFinish,
  };
};
