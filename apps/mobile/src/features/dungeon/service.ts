import {
  type Action,
  type Dir,
  type GameState,
  newGame,
  step,
  tileAt,
  xpToNext,
} from "@kaidan/core";
import { Asset } from "expo-asset";
import { useCallback, useEffect, useState } from "react";
import type { LayoutChangeEvent } from "react-native";
import { Gesture } from "react-native-gesture-handler";
import { getSaveData, setSaveData } from "./datasources/save-data";
import { transformEffects, transformScene } from "./scene/transform";
import { transformHud, transformSwipe } from "./transform";

/** キャラクターの絵（Kenney「Tiny Dungeon」、CC0） */
const SPRITE_SHEET = require("../../../assets/sprites/tiny-dungeon.png");
/** ダメージの数字（0〜9 を横に並べた自作のドット絵） */
const DIGITS = require("../../../assets/sprites/digits.png");
/** 盤面（three.js）が読む画像の URI */
const TEXTURES = {
  sprites: Asset.fromModule(SPRITE_SHEET).uri,
  digits: Asset.fromModule(DIGITS).uri,
};

export type Params = Record<string, never>;

/** 今の状態と 1 手前の状態。演出（踏み込み・被弾の数字）は前後の差から組み立てる */
type Game = { state: GameState; previous?: GameState };

/** ゲームの状態を持ち、行動を 1 手ずつ core の step に渡す。画面に出す形にして返す */
export const useService = (_params: Params = {}) => {
  const [game, setGame] = useState<Game>();
  // セーブを読み、なければ新しく始める。状態が変わるたびに保存する
  useEffect(() => {
    let active = true;
    void getSaveData().then((saved) => {
      if (active) setGame({ state: saved ?? newGame(Date.now()) });
    });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (game) void setSaveData(game.state);
  }, [game]);
  // 盤面に使える領域。測れるまでは盤面を描かない
  const [area, setArea] = useState<{ width: number; height: number }>();
  const handleBoardLayout = useCallback(
    (e: LayoutChangeEvent) => setArea(e.nativeEvent.layout),
    [],
  );

  const handleAction = useCallback(
    (action: Action) =>
      setGame((g) => g && { state: step(g.state, action), previous: g.state }),
    [],
  );
  const move = (dir: Dir) => () => handleAction({ type: "move", dir });

  return {
    scene: game && area && transformScene(game.state, area),
    effects: game && transformEffects(game.state, game.previous),
    textures: TEXTURES,
    gesture: Gesture.Pan()
      .runOnJS(true)
      .onEnd((e) => {
        const dir = transformSwipe(e);
        if (dir) handleAction({ type: "move", dir });
      }),
    hud:
      game && transformHud(game.state, { nextXp: xpToNext(game.state.level) }),
    onStairs: game
      ? tileAt(game.state.map, game.state.player.pos) === "stairs"
      : false,
    dead: game?.state.status === "dead",
    handleBoardLayout,
    handleUp: move("up"),
    handleDown: move("down"),
    handleLeft: move("left"),
    handleRight: move("right"),
    handleWait: () => handleAction({ type: "wait" }),
    handleDescend: () => handleAction({ type: "descend" }),
    handleRestart: () => setGame({ state: newGame(Date.now()) }),
  };
};
