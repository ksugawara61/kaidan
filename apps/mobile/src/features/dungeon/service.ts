import {
  type Action,
  type Dir,
  type GameState,
  newGame,
  step,
  tileAt,
} from "@kaidan/core";
import { useCallback, useEffect, useState } from "react";
import { getSaveData, setSaveData } from "./datasources/save-data";

export type Params = Record<string, never>;

/** ゲームの状態を持ち、行動を 1 手ずつ core の step に渡す。変わるたびに保存する */
export const useService = (_params: Params = {}) => {
  const [state, setState] = useState<GameState | undefined>(undefined);

  useEffect(() => {
    let active = true;
    void getSaveData().then((saved) => {
      if (active) setState(saved ?? newGame(Date.now()));
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (state) void setSaveData(state);
  }, [state]);

  const act = useCallback((action: Action) => {
    setState((current) => (current ? step(current, action) : current));
  }, []);

  const handleMove = useCallback(
    (dir: Dir) => act({ type: "move", dir }),
    [act],
  );
  const handleWait = useCallback(() => act({ type: "wait" }), [act]);
  const handleDescend = useCallback(() => act({ type: "descend" }), [act]);
  const handleRestart = useCallback(() => setState(newGame(Date.now())), []);

  const onStairs = state
    ? tileAt(state.map, state.player.pos) === "stairs"
    : false;

  return {
    state,
    onStairs,
    handleMove,
    handleWait,
    handleDescend,
    handleRestart,
  };
};
