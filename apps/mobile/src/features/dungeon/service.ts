import {
  type Action,
  type Dir,
  type GameState,
  newGame,
  type RunRecord,
  recordRun,
  step,
  summarizeGame,
} from "@kaidan/core";
import { Asset } from "expo-asset";
import { ImpactFeedbackStyle, impactAsync, selectionAsync } from "expo-haptics";
import { useEffect, useState } from "react";
import { type LayoutChangeEvent, Platform } from "react-native";
import { Gesture } from "react-native-gesture-handler";
import { getSaveData, setSaveData } from "./datasources/save-data";
import { transformInventory } from "./inventory/transform";
import { transformMinimap } from "./minimap/transform";
import { transformEffects } from "./scene/effects";
import { transformScene } from "./scene/transform";
import { transformDungeon, transformSwipe } from "./transform";

/**
 * プレイヤー・敵・床に置く物の絵（scripts/{hero,enemy,item}-sprites.mjs で作る自作のドット絵）。
 * プレイヤーと敵は待機・歩き・攻撃のコマを並べている
 */
const HERO = require("../../../assets/sprites/hero.png");
const ENEMIES = require("../../../assets/sprites/enemies.png");
const ITEMS = require("../../../assets/sprites/items.png");
/** ダメージの数字（0〜9 を横に並べた自作のドット絵） */
const DIGITS = require("../../../assets/sprites/digits.png");
/** 壁と床の石の質感（色と凹凸。scripts/terrain-textures.mjs で作る自作の画像） */
const STONE = require("../../../assets/terrain/stone.png");
const STONE_NORMAL = require("../../../assets/terrain/stone-normal.png");

/** 盤面（three.js）が読む画像の URI */
const TEXTURES = {
  hero: Asset.fromModule(HERO).uri,
  enemies: Asset.fromModule(ENEMIES).uri,
  items: Asset.fromModule(ITEMS).uri,
  digits: Asset.fromModule(DIGITS).uri,
  stone: Asset.fromModule(STONE).uri,
  stoneNormal: Asset.fromModule(STONE_NORMAL).uri,
};

/**
 * seed を渡すとそのシードで新しく始め、なければセーブの続きから（なければ新しく）始める。
 * 冒険が終わると onFinish に記録を渡す（結果の画面は渡した先が出す）
 */
export type Params = {
  seed?: number | undefined;
  onFinish?: (record: RunRecord) => void;
};

/** 今の状態と 1 手前の状態とその手。演出（踏み込み・被弾の数字・飛ぶ矢）は前後の差と手から組み立てる */
type Game = { state: GameState; previous?: GameState; action?: Action };

/** 持ち物の画面のボタン。閉じるのは画面の中だけで、ほかは行動になる（label は名前を付ける） */
type InventoryCommand =
  | "close"
  | "label"
  | "use"
  | "throw"
  | "drop"
  | "swap"
  | "pickup";

/** パッドの右側のボタン */
type Command = "attack" | "descend" | "pickup";

/**
 * 行動したときの手応え（iPhone の Taptic Engine）。攻撃は強め、ほかは軽いカチッという感触にする。
 * web では Android のブラウザが毎歩ぶるっと震えてしまうので鳴らさない
 */
const FEEL: Partial<Record<Action["type"], () => Promise<void>>> =
  Platform.OS === "web"
    ? {}
    : {
        attack: () => impactAsync(ImpactFeedbackStyle.Medium),
        move: selectionAsync,
        face: selectionAsync,
        wait: selectionAsync,
        search: selectionAsync,
        descend: () => impactAsync(ImpactFeedbackStyle.Light),
        pickup: selectionAsync,
      };

/** 開いている持ち物の画面。selected は選んでいる持ち物の位置、labeling は名前を入力しているところ */
type Panel = { selected: number | undefined; labeling: boolean };

/** ゲームの状態を持ち、行動を 1 手ずつ core の step に渡す。画面に出す形にして返す */
export const useService = ({ seed, onFinish }: Params = {}) => {
  const [game, setGame] = useState<Game>();
  // シードがなければセーブを読み、なければ新しく始める（シードは作り直すまで変わらない）
  useEffect(() => {
    void Promise.resolve(seed === undefined && getSaveData()).then((saved) =>
      setGame({ state: saved || newGame(seed ?? Date.now()) }),
    );
  }, [seed]);
  // 状態が変わるたびに保存し、この手で冒険が終わったら記録を渡す
  useEffect(() => {
    if (!game) return;
    void setSaveData(game.state);
    const record =
      game.previous?.status === "playing" && recordRun(game.state, Date.now());
    if (record) onFinish?.(record);
  }, [game, onFinish]);
  // 盤面に使える領域。測れるまでは盤面を描かない
  const [area, setArea] = useState<{ width: number; height: number }>();
  const handleAction = (action: Action) => {
    void FEEL[action.type]?.();
    setGame(
      (g) => g && { state: step(g.state, action), previous: g.state, action },
    );
  };

  // 向きを変えるだけのモード。パッドで歩かず、その方向を向く
  const [turning, setTurning] = useState(false);
  // 持ち物の画面。閉じていれば undefined
  const [panel, setPanel] = useState<Panel>();
  // 持ち物の画面・盤面に重ねるミニマップも、HUD などと一緒に読み込めたら出す
  const view = game && {
    ...transformDungeon(summarizeGame(game.state)),
    inventory: transformInventory(summarizeGame(game.state), { ...panel }),
    minimap: transformMinimap(game.state),
  };

  return {
    scene: game && area && transformScene(game.state, area),
    effects: game && transformEffects(game.state, game.previous, game.action),
    textures: TEXTURES,
    gesture: Gesture.Pan()
      .runOnJS(true)
      .onEnd((e) => {
        const dir = transformSwipe(e);
        if (dir) handleAction({ type: "move", dir });
      }),
    // 読み込むまでは HUD などの代わりに loading を持つ（画面はこれで読み込み中かを見分ける）
    ...(view ?? { loading: true as const }),
    inventoryOpen: panel !== undefined,
    turning,
    handleBoardLayout: (e: LayoutChangeEvent) => setArea(e.nativeEvent.layout),
    /** パッドを押した。face（向きを変えるだけのモードか長押し）なら向くだけ、そうでなければ歩く（敵がいれば向くだけで、殴るのは攻撃のボタン） */
    handleMove: (dir: Dir, face = turning) =>
      handleAction({ type: face ? "face" : "move", dir }),
    handleTurn: () => setTurning((t) => !t),
    /** 待つ。search なら 1 ターン使って周りの罠を探す */
    handleWait: (search = false) =>
      handleAction({ type: search ? "search" : "wait" }),
    /** attack は歩かずに向いている方向を攻撃し、descend は階段を降り、pickup は足元の道具を拾う */
    handleCommand: (type: Command) => handleAction({ type }),
    /** 持ち物の画面を開く。位置を渡せばその持ち物を選び、labeling なら名前の入力欄を開く */
    handleSelectItem: (i?: number, labeling = false) =>
      setPanel({ selected: i, labeling }),
    /** 使う・投げる・置く・交換・拾うと画面を閉じる。名前を付けた（label）ときは開いたまま */
    handleInventory: (type: InventoryCommand, text = "") => {
      const id = view?.inventory.ids[panel?.selected ?? -1];
      setPanel(
        type === "label" ? panel && { ...panel, labeling: false } : undefined,
      );
      if (id !== undefined && type !== "close")
        handleAction(type === "pickup" ? { type } : { type, item: id, text });
    },
  };
};
