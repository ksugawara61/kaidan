import {
  type Dungeon,
  type Job,
  MATERIAL_DEFS,
  type RunRecord,
  summarizeDungeons,
  summarizeJobs,
} from "@kaidan/core";
import { useCallback, useEffect, useState } from "react";
import { getRecordsData, setRecordsData } from "./datasources/records";
import { getResumeData } from "./datasources/resume";
import { setBankedRunData } from "./datasources/stash";
import {
  transformDungeons,
  transformJobs,
  transformRecords,
  transformResult,
} from "./transform";

export type Params = Record<string, never>;

/** タイトル・ダンジョンを選ぶ・職業を選ぶ・冒険・記録・工房・討伐図鑑のどれを出しているか */
type Screen =
  | "title"
  | "dungeons"
  | "jobs"
  | "play"
  | "records"
  | "workshop"
  | "bestiary";

/**
 * 新しく入るダンジョンとそのシード・職業。seed が undefined なら続きから（職業とダンジョンはセーブのもの）。
 * nonce は同じシードでも入り直すため
 */
type Entry = {
  seed: number | undefined;
  job: Job;
  dungeon: Dungeon;
  nonce: number;
};

/** 職業とダンジョンを選ぶ画面の並びと素材の名前（変わらないので 1 度だけ作る） */
const CATALOG = {
  jobs: summarizeJobs(),
  dungeons: summarizeDungeons(),
  materials: MATERIAL_DEFS,
};
const JOBS = CATALOG.jobs;

/** まだどこにも入っていないとき（続きからの既定） */
const FIRST_ENTRY: Entry = {
  seed: undefined,
  job: "swordsman",
  dungeon: "deep",
  nonce: 0,
};

/** 記録は新しい順にこの数まで残す */
const RECORD_LIMIT = 50;

/** 画面の切り替えと冒険の記録を持つ */
export const useService = (_params: Params = {}) => {
  const [screen, setScreen] = useState<Screen>("title");
  const [entry, setEntry] = useState<Entry>(FIRST_ENTRY);
  // ダンジョンを選ぶ画面で選び、職業を選んだら入る
  const [dungeon, setDungeon] = useState<Dungeon>("deep");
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
  const enter = useCallback(
    (
      seed: number | undefined,
      job: Job = "swordsman",
      at: Dungeon = "deep",
    ) => {
      setEntry((e) => ({ seed, job, dungeon: at, nonce: e.nonce + 1 }));
      setFinished(undefined);
      setScreen("play");
    },
    [],
  );

  // 冒険の画面の effect が依存するので、毎回作り直さない
  const handleFinish = useCallback((record: RunRecord) => {
    setFinished(record);
    void setBankedRunData(record);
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
    dungeons: transformDungeons(CATALOG.dungeons),
    jobs: transformJobs(JOBS),
    records: transformRecords(records, CATALOG),
    result: finished && transformResult(finished, CATALOG),
    /** いま終わった冒険（ボスを倒していれば、結果の前に討伐レポートを出し、討伐図鑑に足す） */
    finished,
    /** 冒険に出る前にダンジョンを選ぶ */
    handleStart: () => setScreen("dungeons"),
    /** 選んだダンジョン（並びの i 番目）に入る職業を選ぶ */
    handlePickDungeon: (i: number) => {
      setDungeon(CATALOG.dungeons[i]?.dungeon ?? "deep");
      setScreen("jobs");
    },
    /** 選んだ職業（並びの i 番目）で、選んだダンジョンに新しく入る */
    handlePickJob: (i: number) => enter(Date.now(), JOBS[i]?.job, dungeon),
    handleContinue: () => enter(undefined),
    handleRecords: () => setScreen("records"),
    handleWorkshop: () => setScreen("workshop"),
    handleBestiary: () => setScreen("bestiary"),
    handleTitle: () => setScreen("title"),
    /** 記録の i 番目と同じダンジョンに、同じ職業でもう一度入る */
    handleRetryRecord: (i: number) =>
      enter(records[i]?.seed, records[i]?.job, records[i]?.dungeon),
    /** いま終わった冒険と同じダンジョンに、同じ職業でもう一度入る */
    handleRetry: () => enter(finished?.seed, finished?.job, finished?.dungeon),
    /** 冒険が終わったら結果を出し、記録に足して保存し、持ち帰った素材を倉庫に足す */
    handleFinish,
  };
};
