import {
  type Action,
  type Dir,
  type GameState,
  newGame,
  step,
  summarizeGame,
} from "@kaidan/core";
import { Asset } from "expo-asset";
import { useCallback, useEffect, useState } from "react";
import type { LayoutChangeEvent } from "react-native";
import { Gesture } from "react-native-gesture-handler";
import { getSaveData, setSaveData } from "./datasources/save-data";
import { transformEffects, transformScene } from "./scene/transform";
import { transformDungeon, transformSwipe } from "./transform";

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

/** 持ち物の画面のボタン。閉じるのは画面の中だけで、ほかは行動になる（label は名前を付ける） */
type InventoryCommand = "close" | "label" | "use" | "throw" | "drop";

/** 開いている持ち物の画面。selected は選んでいる持ち物の位置、labeling は名前を入力しているところ */
type Panel = { selected: number | undefined; labeling: boolean };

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

  // 持ち物の画面。閉じていれば undefined
  const [panel, setPanel] = useState<Panel>();
  const view =
    game && transformDungeon(summarizeGame(game.state), { ...panel });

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
    ...view,
    inventoryOpen: panel !== undefined,
    handleBoardLayout,
    handleMove: (dir: Dir) => handleAction({ type: "move", dir }),
    handleFace: (dir: Dir) => handleAction({ type: "face", dir }),
    /** 待つ。search なら 1 ターン使って周りの罠を探す */
    handleWait: (search = false) =>
      handleAction({ type: search ? "search" : "wait" }),
    handleDescend: () => handleAction({ type: "descend" }),
    handleRestart: () => setGame({ state: newGame(Date.now()) }),
    /** 持ち物の画面を開く。位置を渡せばその持ち物を選び、labeling なら名前の入力欄を開く */
    handleSelectItem: (i?: number, labeling = false) =>
      setPanel({ selected: i, labeling }),
    /** 使う・投げる・置くと画面を閉じる。名前を付けた（label）ときは開いたまま */
    handleInventory: (type: InventoryCommand, text = "") => {
      const id = game?.state.inventory[panel?.selected ?? -1]?.id;
      setPanel(
        type === "label" ? panel && { ...panel, labeling: false } : undefined,
      );
      if (id !== undefined && type !== "close")
        handleAction({ type, item: id, text });
    },
  };
};
