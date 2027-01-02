import type { GameSummary, LastStep } from "@kaidan/core";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "react-native-reanimated";
import { transformIntro } from "./transform";

/**
 * 今の状態（summary）と最後の 1 手（last）。onPlay は登場シーンを流し始めた・閉じたときに呼ぶ
 * （流しているあいだ、画面は手を進めず、盤面のカメラをボスへ向ける）。children は登場シーンの下に置く画面
 */
export type Params = {
  summary: GameSummary;
  last: LastStep | undefined;
  onPlay: (playing: boolean) => void;
  children?: ReactNode;
};

/**
 * 登場シーンの流れ（秒）。盤面のカメラ（board/stage/entrance の transform の TIMELINE）と合わせ、
 * ボスが吠え始めた少しあとに名前を出し、カメラがいつもの視点へ戻り始めると上下の黒帯を引き、戻り終えたら閉じる
 */
const TIMELINE = { name: 2.0, release: 3.3, end: 3.9 } as const;
/** 視差効果を減らす設定のとき。カメラは動かさずボスを映したままにするので、名前はすぐ出し、短めに閉じる */
const STILL_END = 2.5;

/**
 * ボス階に着いた手のあと、登場シーンの上下の黒帯と名前を時刻に合わせて出し入れし、流し終えたら閉じる。
 * 画面に触れると飛ばす（その触れた指は、下のパッドやボタンには届かない）。閉じた手では二度と流さない
 */
export const useService = ({ summary, last, onPlay, children }: Params) => {
  const still = useReducedMotion();
  // 流し終えた（飛ばした）手。この手のあとは流さない
  const [seen, setSeen] = useState<LastStep>();
  const intro = last === seen ? undefined : transformIntro(summary, last);
  const playing = intro !== undefined;
  // 0: 始めたところ、1: 黒帯を下ろした、2: 名前を出した、3: 黒帯を引いた
  const [phase, setPhase] = useState(0);
  // 画面が描き直されても時計を数え直さないよう、呼び先は ref で持つ
  const calls = useRef({ onPlay, close: () => setSeen(last) });
  useEffect(() => {
    calls.current = { onPlay, close: () => setSeen(last) };
  });
  useEffect(() => {
    calls.current.onPlay(playing);
    if (!playing) return undefined;
    const at = (seconds: number, next: () => void) =>
      setTimeout(next, seconds * 1000);
    const close = () => calls.current.close();
    const timers = still
      ? [at(0, () => setPhase(2)), at(STILL_END, close)]
      : [
          at(0, () => setPhase(1)),
          at(TIMELINE.name, () => setPhase(2)),
          at(TIMELINE.release, () => setPhase(3)),
          at(TIMELINE.end, close),
        ];
    return () => timers.forEach(clearTimeout);
  }, [playing, still]);

  return {
    children,
    intro: intro && {
      ...intro,
      still,
      framed: phase === 1 || phase === 2,
      named: phase === 2,
    },
    handleSkip: () => setSeen(last),
  };
};
