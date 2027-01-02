import type { FC } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { GestureDetector } from "react-native-gesture-handler";
import { Actions } from "./components/actions";
import { Controls } from "./components/controls";
import { DPad } from "./components/dpad";
import { Hud } from "./components/hud";
import { LogOverlay } from "./components/log-overlay";
import { type Params as Props, useService } from "./service";
import { Board } from "./sub-features/board";
import { Checkout } from "./sub-features/checkout";
import { Intro } from "./sub-features/intro";
import { Inventory } from "./sub-features/inventory";
import { Minimap } from "./sub-features/minimap";
import { Playback } from "./sub-features/playback";
import { Shortcuts } from "./sub-features/shortcuts";
import { Skills } from "./sub-features/skills";

/**
 * ダンジョンの画面。8 方向パッドかスワイプで 1 マス移動（敵がいれば向くだけ）、攻撃は攻撃のボタンだけで向いている方向を攻撃、
 * 「向き」かパッドの長押しで向きだけ変え、中央で 1 ターン待つ。攻撃の上の 3 枠に登録した矢・技は 1 回押すだけで使う。ログ（左上）・ミニマップ（右上）と
 * パッド（左下）・ボタン（右下）は盤面に重ね、盤面を画面いっぱいに使う。店主が確かめているときは、その上に確認の窓を重ねる。
 * ボス階に着いたときは登場シーンを画面全体に重ね、流し終えるか触れて飛ばすまで手を進めない
 */
export const Dungeon: FC<Props> = (props) => {
  const s = useService(props);

  if ("loading" in s) return <ActivityIndicator style={styles.loading} />;

  return (
    <Intro summary={s.summary} last={s.board?.last} onPlay={s.handlePlay}>
      {s.playback && <Playback {...s.playback} />}
      <Hud {...s.hud} />
      <Checkout summary={s.summary} onAction={s.handleAction}>
        <GestureDetector gesture={s.gesture}>
          <View style={styles.board} onLayout={s.handleBoardLayout}>
            {s.board && <Board {...s.board} />}
          </View>
        </GestureDetector>
        <View style={styles.top}>
          <LogOverlay {...s.log} />
          <Minimap state={s.state} />
        </View>
        <View style={styles.pad}>
          <DPad
            {...s.pad}
            turning={s.turning}
            onMove={s.handleMove}
            onWait={s.handleWait}
          />
          <Shortcuts summary={s.summary} onAction={s.handleAction}>
            <Controls
              over={s.over}
              turning={s.turning}
              onInventory={s.handleSelectItem}
              onTurn={s.handleTurn}
            />
            <Actions
              over={s.over}
              spot={s.spot}
              onCommand={s.handleCommand}
              skills={s.hasSkills}
              onSkills={s.handleSkills}
            />
          </Shortcuts>
        </View>
      </Checkout>
      {s.panel === "skills" && (
        <Skills
          summary={s.summary}
          onClose={s.handleClosePanel}
          onAction={s.handleAction}
        />
      )}
      {s.panel && s.panel !== "skills" && (
        <Inventory
          summary={s.summary}
          {...s.panel}
          onSelect={s.handleSelectItem}
          onClose={s.handleClosePanel}
          onAction={s.handleAction}
        />
      )}
    </Intro>
  );
};

const styles = StyleSheet.create({
  board: { alignItems: "center", flex: 1, justifyContent: "center" },
  // ログ（左上）とミニマップ（右上）。盤面に重ね、触れてもスワイプを邪魔しない
  top: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 8,
    left: 8,
    pointerEvents: "box-none",
    position: "absolute",
    right: 8,
    top: 6,
  },
  // パッド（左下）と、持ち物・向き・攻撃（右下）。盤面に重ね、ボタンのないところは下の盤面にスワイプが届く
  pad: {
    alignItems: "flex-end",
    bottom: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    left: 8,
    pointerEvents: "box-none",
    position: "absolute",
    right: 8,
  },
  loading: { flex: 1 },
});
