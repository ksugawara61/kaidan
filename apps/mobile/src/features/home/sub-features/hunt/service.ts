import type { HuntReport, RunRecord } from "@kaidan/core";
import {
  ImpactFeedbackStyle,
  impactAsync,
  NotificationFeedbackType,
  notificationAsync,
} from "expo-haptics";
import { type ReactNode, useEffect, useState } from "react";
import { Platform } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { setHuntedRunData } from "./datasources/hunt";
import { transformHunt, transformWaiting } from "./transform";

/** record はいま終わった冒険。children は討伐レポートを閉じたあとに出す画面（いつもの結果） */
export type Params = {
  record: RunRecord | undefined;
  children?: ReactNode;
};

/**
 * 演出の進み（ミリ秒）。段 1:「討伐！」の判を押す、2: 身長と体重が回り始める、3: 身長が止まる、
 * 4: 体重が止まる、5: 金の印が出る。数字は TICK ごとに入れ替える
 */
const TIMELINE = [80, 700, 1500, 2300, 2750] as const;
const TICK = 70;
/** 閉じたあと、下の画面のボタンに触れられるようになるまで（閉じた指がそのまま押さないように） */
const GUARD = 450;
/** 最後の段（金の印を出した） */
const LAST = TIMELINE.length;

/** web では震わせない（expo-haptics がない） */
const buzz =
  Platform.OS === "web"
    ? { stamp: () => undefined, stop: () => undefined, badge: () => undefined }
    : {
        stamp: () => void impactAsync(ImpactFeedbackStyle.Heavy),
        stop: () => void impactAsync(ImpactFeedbackStyle.Light),
        badge: () => void notificationAsync(NotificationFeedbackType.Success),
      };

/**
 * ボスを倒したら、倒したボスを討伐図鑑に足して保存し（レポートを見ている途中でアプリを閉じても残る）、
 * いつもの結果の前に討伐レポートを出す。判を押して震わせ、身長と体重の数字を回して止め、
 * 記録を更新していれば金の印を出す。視差効果を減らす設定では回さずに最後の形ですぐ出す。
 * 触れると、途中なら最後の形まで飛ばし、最後の形なら閉じていつもの結果へ進む
 */
export const useService = ({ record, children }: Params) => {
  const still = useReducedMotion();
  // 図鑑に足し終えたか（report はそのときの討伐レポート）。読み書きに失敗しても終わったことにして、結果を出す
  const [settled, setSettled] = useState<{ report?: HuntReport }>();
  // 終わった冒険が届いたらすぐ図鑑に足す（同じ冒険は図鑑が覚えていて二重に数えない）
  useEffect(() => {
    if (!record) return;
    void setHuntedRunData(record).then(
      (report) => setSettled({ report }),
      () => setSettled({}),
    );
  }, [record]);
  const report = settled?.report;
  // 視差効果を減らす設定では、回さずに最後の段から出す
  const [played, setStage] = useState(0);
  const stage = still ? LAST : played;
  const [tick, setTick] = useState(0);
  const [closed, setClosed] = useState(false);
  const [guarded, setGuarded] = useState(false);
  const shown = report !== undefined;
  useEffect(() => {
    if (!shown || still) return undefined;
    // 触れて飛ばしたあとに来た段で、戻らないようにする
    const timers = TIMELINE.map((ms, i) =>
      setTimeout(() => setStage((s) => Math.max(s, i + 1)), ms),
    );
    return () => timers.forEach(clearTimeout);
  }, [shown, still]);
  // 体重が止まるまで数字を回す
  const rolling = shown && !still && stage < 4;
  useEffect(() => {
    if (!rolling) return undefined;
    const ticker = setInterval(() => setTick((t) => t + 1), TICK);
    return () => clearInterval(ticker);
  }, [rolling]);
  // 判を押したときに強く、数字が止まるたびに軽く、金の印で大きく震わせる（飛ばしたときは金の印の 1 回だけ）
  useEffect(() => {
    if (stage === 1) buzz.stamp();
    if (stage === 3 || stage === 4) buzz.stop();
    if (stage !== LAST || !report) return;
    if (report.best || report.first) buzz.badge();
    // 視差効果を減らす設定では段 1 を通らないので、最後の形で判の分を震わせる
    else if (still) buzz.stamp();
  }, [stage, report, still]);
  useEffect(() => {
    if (!guarded) return undefined;
    const timer = setTimeout(() => setGuarded(false), GUARD);
    return () => clearTimeout(timer);
  }, [guarded]);

  return {
    children,
    still,
    guarded,
    // ボスを倒したが、図鑑に足し終えるまでは結果を隠して待つ
    covered: transformWaiting(record, { settled: settled !== undefined }),
    /** 判を押した・数字を出した・最後の形まで出した */
    stamped: stage >= 1,
    measuring: stage >= 2,
    done: stage >= LAST,
    view: report && !closed && transformHunt(report, { stage, tick }),
    /** 途中なら最後の形まで飛ばし、最後の形なら閉じる */
    handlePress: () => {
      if (stage < LAST) return setStage(LAST);
      setClosed(true);
      setGuarded(true);
    },
  };
};
