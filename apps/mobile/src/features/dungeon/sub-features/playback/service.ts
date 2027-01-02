import type { Action, GameState, GameStore, LastStep } from "@kaidan/core";
import { ImpactFeedbackStyle, impactAsync, selectionAsync } from "expo-haptics";
import { useEffect, useRef } from "react";
import { Platform } from "react-native";
import { type BeatsView, transformBeats } from "./transform";

/**
 * store は core の store。onShow は画面に出すコマ（盤面・HUD・ログはこの state で出す）を渡す。
 * beat はコマの通し番号で、盤面の演出を作り直す鍵にする（同じターンのコマが続いても作り直す）。
 * onEnd は冒険が終わった手を最後のコマまで見せ終えたときに呼ぶ
 */
export type Params = {
  store: GameStore;
  onShow: (shown: {
    state: GameState;
    last: LastStep | undefined;
    beat: number;
  }) => void;
  onEnd: () => void;
};

/**
 * 行動したときの手応え（iPhone の Taptic Engine）。攻撃は強め、ほかは軽いカチッという感触にする。
 * web では Android のブラウザが毎歩ぶるっと震えてしまうので鳴らさない
 */
const FEEL: Partial<Record<Action["type"], () => Promise<void>>> =
  Platform.OS === "web"
    ? {}
    : {
        attack: () => impactAsync(ImpactFeedbackStyle.Medium),
        skill: () => impactAsync(ImpactFeedbackStyle.Medium),
        move: selectionAsync,
        face: selectionAsync,
        wait: selectionAsync,
        search: selectionAsync,
        descend: () => impactAsync(ImpactFeedbackStyle.Light),
        pickup: selectionAsync,
        answer: selectionAsync,
      };

/**
 * store を購読し、1 手をコマに分けて順に onShow へ渡す（プレイヤーの行動 → 攻撃した敵 1 体ずつ、研ぐ手は 1 手ずつ）。
 * 見せている途中で次の手が来たら、残りのコマは飛ばしてすぐ次の手を見せる（手は捨てない）。
 * 手を見せ始めるときに、その手の手応えを返す
 */
export const useService = ({ store, onShow, onEnd }: Params) => {
  // 画面が描き直されても購読し直さないよう、呼び先は ref で持つ
  const calls = useRef({ onShow, onEnd });
  useEffect(() => {
    calls.current = { onShow, onEnd };
  });
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let beat = 0;
    const unsubscribe = store.subscribe(({ game, last }) => {
      if (!last) return;
      clearTimeout(timer);
      void FEEL[last.action.type]?.();
      const ends =
        last.previous.status === "playing" && game.status !== "playing";
      const play = ([next, ...rest]: BeatsView) => {
        if (!next) return ends && calls.current.onEnd();
        beat += 1;
        calls.current.onShow({ state: next.game, last: next.last, beat });
        timer = setTimeout(() => play(rest), next.hold);
      };
      play(transformBeats(game, last));
    });
    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, [store]);
};
