import {
  type Action,
  type Dir,
  type GameState,
  newGame,
  step,
  tileAt,
} from "@kaidan/core";
import { useImage } from "@shopify/react-native-skia";
import { useCallback, useEffect, useState } from "react";
import type { LayoutChangeEvent } from "react-native";
import { Gesture } from "react-native-gesture-handler";
import { getSaveData, setSaveData } from "./datasources/save-data";
import { transformBoard, transformSwipe } from "./transform";

/** キャラクターの絵（Kenney「Tiny Dungeon」、CC0） */
const SPRITE_SHEET = require("../../../assets/sprites/tiny-dungeon.png");

export type Params = Record<string, never>;

/** ゲームの状態を持ち、行動を 1 手ずつ core の step に渡す。画面に出す形にして返す */
export const useService = (_params: Params = {}) => {
  const [state, setState] = useState<GameState | undefined>(undefined);
  // セーブを読み、なければ新しく始める。状態が変わるたびに保存する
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
  // 盤面に使える領域。測れるまでは盤面を描かない
  const [area, setArea] = useState<{ width: number; height: number }>();
  const handleBoardLayout = useCallback(
    (e: LayoutChangeEvent) => setArea(e.nativeEvent.layout),
    [],
  );
  const sprites = useImage(SPRITE_SHEET);

  const handleAction = useCallback(
    (action: Action) =>
      setState((current) => (current ? step(current, action) : current)),
    [],
  );
  const move = (dir: Dir) => () => handleAction({ type: "move", dir });
  const handleRestart = useCallback(() => setState(newGame(Date.now())), []);

  const pan = Gesture.Pan()
    .runOnJS(true)
    .onEnd((e) => {
      const dir = transformSwipe(e);
      if (dir) handleAction({ type: "move", dir });
    });

  return {
    board: state && area ? transformBoard(state, area) : undefined,
    sprites,
    gesture: pan,
    hud: state && {
      depth: state.depth,
      turn: state.turn,
      hp: state.player.hp,
      maxHp: state.player.maxHp,
      log: state.log,
    },
    onStairs: state ? tileAt(state.map, state.player.pos) === "stairs" : false,
    dead: state?.status === "dead",
    handleBoardLayout,
    handleUp: move("up"),
    handleDown: move("down"),
    handleLeft: move("left"),
    handleRight: move("right"),
    handleWait: () => handleAction({ type: "wait" }),
    handleDescend: () => handleAction({ type: "descend" }),
    handleRestart,
  };
};
