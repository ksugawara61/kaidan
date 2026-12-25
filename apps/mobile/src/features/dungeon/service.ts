import {
  type Action,
  type Dir,
  type GameState,
  newGame,
  step,
  tileAt,
  xpToNext,
} from "@kaidan/core";
import { useImage } from "@shopify/react-native-skia";
import { Asset } from "expo-asset";
import { useCallback, useEffect, useState } from "react";
import type { LayoutChangeEvent } from "react-native";
import { Gesture } from "react-native-gesture-handler";
import { getSaveData, setSaveData } from "./datasources/save-data";
import { transformEffects, transformScene } from "./scene/transform";
import { transformBoard, transformHud, transformSwipe } from "./transform";

/** キャラクターの絵（Kenney「Tiny Dungeon」、CC0） */
const SPRITE_SHEET = require("../../../assets/sprites/tiny-dungeon.png");
/** ダメージの数字（0〜9 を横に並べた自作のドット絵） */
const DIGITS = require("../../../assets/sprites/digits.png");
/** HD-2D 風の盤面（three.js）が読む画像の URI */
const TEXTURES = {
  sprites: Asset.fromModule(SPRITE_SHEET).uri,
  digits: Asset.fromModule(DIGITS).uri,
};

/** web では URL の ?view=hd2d で HD-2D 風から始められる（見比べやすくするため） */
const START_HD2D = /view=hd2d/.test(String(globalThis.location?.search));

export type Params = Record<string, never>;

/** 今の状態と 1 手前の状態。HD-2D 風の演出（踏み込み・被弾の数字）は前後の差から組み立てる */
type Game = { state: GameState; previous?: GameState };

/** ゲームの状態を持ち、行動を 1 手ずつ core の step に渡す。画面に出す形にして返す */
export const useService = (_params: Params = {}) => {
  const [game, setGame] = useState<Game>();
  // 盤面の描き方。真上から見た 2D（Skia）が既定で、hd2d は three.js で斜めから見た 3D
  const [hd2d, setHd2d] = useState(START_HD2D);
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
  const sprites = useImage(SPRITE_SHEET);

  const handleAction = useCallback(
    (action: Action) =>
      setGame((g) => g && { state: step(g.state, action), previous: g.state }),
    [],
  );
  const move = (dir: Dir) => () => handleAction({ type: "move", dir });

  return {
    hd2d,
    // 2D（board）と HD-2D 風（scene と演出の effects）のどちらで描くかは画面が hd2d で選ぶ
    ...(game &&
      area && {
        board: transformBoard(game.state, area),
        scene: transformScene(game.state, area),
      }),
    effects: game && transformEffects(game.state, game.previous),
    sprites,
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
    handleToggleRenderer: () => setHd2d((v) => !v),
  };
};
