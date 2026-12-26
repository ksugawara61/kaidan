import type { Input } from "@kaidan/dochu-core";
import { useState } from "react";
import { Gesture } from "react-native-gesture-handler";

/** 押し始め（down: true）と離し（down: false）を親に伝える */
export type Params = { onKey: (key: keyof Input, down: boolean) => void };

/** 画面のボタン。左右・投げる・斬る・跳ぶ */
const KEYS: readonly (keyof Input)[] = [
  "left",
  "right",
  "throw",
  "attack",
  "jump",
];

const NONE: Record<keyof Input, boolean> = {
  left: false,
  right: false,
  jump: false,
  attack: false,
  throw: false,
};

/**
 * ボタンごとの触れ始めと離しを gesture-handler で受ける。React Native の Pressable は同時に 1 つしか
 * 押せないので、指ごとに受けて、走りながら跳ぶ・斬るを押せるようにする（gesture は 1 回だけ作る）
 */
export const useService = ({ onKey }: Params) => {
  const [pressed, setPressed] = useState(NONE);
  const [gestures] = useState(
    () =>
      Object.fromEntries(
        KEYS.map((key) => {
          const press = (down: boolean) => () => {
            onKey(key, down);
            setPressed((p) => ({ ...p, [key]: down }));
          };
          return [
            key,
            Gesture.Manual()
              .runOnJS(true)
              .onTouchesDown(press(true))
              .onTouchesUp(press(false))
              .onTouchesCancelled(press(false)),
          ];
        }),
      ) as Record<keyof Input, ReturnType<typeof Gesture.Manual>>,
  );
  return { gestures, pressed };
};
