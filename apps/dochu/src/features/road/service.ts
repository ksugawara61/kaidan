import {
  type Input,
  newGame,
  NO_INPUT,
  step,
  TUNING,
} from "@kaidan/dochu-core";
import { ImpactFeedbackStyle, impactAsync, selectionAsync } from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import { type LayoutChangeEvent, Platform } from "react-native";
import { getStageData } from "./datasources/stage";
import {
  type FeelView,
  type KeyView,
  transformFeel,
  transformHud,
  transformInput,
} from "./transform";

/** ゲームを進める間隔（1/60 秒）。画面の更新が遅れたときは、まとめて 5 フレームまで進める */
const STEP_MS = 1000 / 60;
const MAX_STEPS = 5;

/** 手応え（iPhone の Taptic Engine）。web では Android のブラウザが震えてしまうので鳴らさない */
const FEEL: Record<NonNullable<FeelView>, () => Promise<void>> | undefined =
  Platform.OS === "web"
    ? undefined
    : {
        heavy: () => impactAsync(ImpactFeedbackStyle.Heavy),
        medium: () => impactAsync(ImpactFeedbackStyle.Medium),
        light: selectionAsync,
      };

/**
 * 道中の 1 面を動かす。ボタン（web ではキーボードも）の押し具合を覚えておき、
 * 決まった間隔で core の step を進める。面の描画（sub-features/scene）には状態と描く領域の大きさを渡す
 */
export const useService = () => {
  const [stage] = useState(getStageData);
  const [state, setState] = useState(() => newGame(stage));
  const [size, setSize] = useState({ width: 0, height: 0 });
  const input = useRef<Input>(NO_INPUT);
  // 時計が読む最新の状態（setState の中で手応えを鳴らさないよう、ref にも持つ）
  const game = useRef(state);
  // ゲームの時計。requestAnimationFrame ごとに、たまった時間のぶんだけ 1/60 秒ずつ進める
  useEffect(() => {
    let [frame, last, carry] = [0, performance.now(), 0];
    const tick = (now: number) => {
      carry = Math.min(carry + now - last, STEP_MS * MAX_STEPS);
      last = now;
      const before = game.current;
      for (; carry >= STEP_MS; carry -= STEP_MS)
        game.current = step(stage, game.current, input.current);
      if (game.current !== before) {
        const feel = transformFeel(before, game.current);
        if (feel) void FEEL?.[feel]();
        setState(game.current);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [stage]);

  // web ではキーボードでも遊べる
  useEffect(() => {
    if (Platform.OS !== "web") return;
    const listen = (down: boolean) => (e: KeyboardEvent) => {
      const next = transformInput(input.current, { key: e.key, down });
      if (next !== input.current) e.preventDefault();
      input.current = next;
    };
    const [onDown, onUp] = [listen(true), listen(false)];
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
    };
  }, []);

  return {
    // 面の描画（sub-features/scene）に渡す。大きさを測るまでは描かない
    scene: size.height > 0 ? { state, stage, ...size } : undefined,
    hud: transformHud(state, { maxHp: TUNING.playerHp }),
    // 画面のボタン（sub-features/pad）が押し具合を伝える
    handleKey: (key: KeyView, down: boolean) => {
      input.current = transformInput(input.current, { key, down });
    },
    handleLayout: ({ nativeEvent: { layout } }: LayoutChangeEvent) =>
      setSize({ width: layout.width, height: layout.height }),
    handleRestart: () => {
      input.current = NO_INPUT;
      game.current = newGame(stage);
      setState(game.current);
    },
  };
};
