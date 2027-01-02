import {
  type Action,
  createGameStore,
  type Dir,
  type Dungeon,
  type GameStore,
  type Job,
  newGame,
  type RunRecord,
  recordRun,
  type StoreListener,
  summarizeGame,
} from "@kaidan/core";
import { ImpactFeedbackStyle, impactAsync, selectionAsync } from "expo-haptics";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { type LayoutChangeEvent, Platform } from "react-native";
import { Gesture } from "react-native-gesture-handler";
import { getLoadoutData } from "./datasources/loadout";
import { getSaveData, setSaveData } from "./datasources/save-data";
import { transformDungeon, transformSwipe } from "./transform";

/**
 * seed を渡すとそのシードと job の職業・dungeon のダンジョンで新しく始め、なければセーブの続きから（なければ新しく）始める。
 * 冒険が終わると onFinish に記録を渡す（結果の画面は渡した先が出す）
 */
export type Params = {
  seed?: number | undefined;
  job?: Job;
  dungeon?: Dungeon;
  onFinish?: (record: RunRecord) => void;
};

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
 * 開いている画面。持ち物の画面なら selected は選んでいる持ち物の位置、labeling は名前を入力しているところ。
 * "skills" は技の画面
 */
type Panel = { selected: number | undefined; labeling: boolean } | "skills";

/**
 * ゲームの状態は core の store（createGameStore）が持ち、行動は dispatch で渡す（状態を変えるのは core の step だけ）。
 * 画面は store を useSyncExternalStore で読み、保存・手応え・記録は store の購読側で行う
 */
export const useService = ({ seed, job, dungeon, onFinish }: Params = {}) => {
  const [store, setStore] = useState<GameStore>();
  // シードがなければセーブを読み、なければ新しく始める（シードは作り直すまで変わらない）
  // 新しく始めるときは、工房で選んだ装備を持ち込む（同じシードでも入るたびに今の持ち込みで）
  useEffect(() => {
    const resume = seed === undefined && getSaveData();
    void Promise.all([resume, getLoadoutData()]).then(([saved, loadout]) => {
      const state = saved || newGame(seed ?? Date.now(), job, dungeon, loadout);
      void setSaveData(state);
      setStore(createGameStore(state));
    });
  }, [seed, job, dungeon]);
  // 購読側。状態が変わるたびに保存し、その手の手応えを返し、この手で冒険が終わったら記録を渡す
  useEffect(() => {
    const listener: StoreListener = ({ game, last }) => {
      void setSaveData(game);
      if (!last) return;
      void FEEL[last.action.type]?.();
      const record = recordRun(game, Date.now());
      if (record && last.previous.status === "playing") onFinish?.(record);
    };
    return store?.subscribe(listener);
  }, [store, onFinish]);
  const subscribe = useCallback(
    (notify: () => void) => store?.subscribe(notify) ?? (() => undefined),
    [store],
  );
  const snapshot = useSyncExternalStore(subscribe, () => store?.getState());
  const { game, last } = snapshot ?? {};
  // 盤面に使える領域。測れるまでは盤面を描かない
  const [area, setArea] = useState<{ width: number; height: number }>();
  // ボス階の登場シーン（sub-features/intro）を流しているか。流しているあいだは、パッド・ボタン・スワイプで手を進めない
  const [intro, setIntro] = useState(false);
  const handleAction = (a: Action) => (intro ? undefined : store?.dispatch(a));

  // 向きを変えるだけのモード。パッドで歩かず、その方向を向く
  const [turning, setTurning] = useState(false);
  // 持ち物か技の画面。閉じていれば undefined
  const [panel, setPanel] = useState<Panel>();
  // 持ち物の画面・盤面に重ねるミニマップ（sub-features）にも、HUD などと一緒に読み込めたら状態を渡す
  const summary = game && summarizeGame(game);
  const view = game &&
    summary && { ...transformDungeon(summary), state: game, summary };

  return {
    // 盤面（sub-features/board）には、領域を測れてから今の状態と最後の 1 手を渡す（登場シーンも最後の 1 手を見る）
    board: game && area && { state: game, last, area, intro },
    /** 登場シーンを流し始めた・閉じた */
    handlePlay: setIntro,
    gesture: Gesture.Pan()
      .runOnJS(true)
      .onEnd((e) => {
        const dir = transformSwipe(e);
        if (dir) handleAction({ type: "move", dir });
      }),
    // 読み込むまでは HUD などの代わりに loading を持つ（画面はこれで読み込み中かを見分ける）
    ...(view ?? { loading: true as const }),
    panel,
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
    handleClosePanel: () => setPanel(undefined),
    /** 技の画面を開く */
    handleSkills: () => setPanel("skills"),
    /** 持ち物の画面で選んだ行動（使う・投げる・置く・交換・拾う） */
    handleAction,
  };
};
