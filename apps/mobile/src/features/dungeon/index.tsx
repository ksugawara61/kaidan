import type { FC } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { GestureDetector } from "react-native-gesture-handler";
import { Actions } from "./components/actions";
import { Controls } from "./components/controls";
import { DPad } from "./components/dpad";
import { Hud } from "./components/hud";
import { Inventory } from "./components/inventory";
import { LogOverlay } from "./components/log-overlay";
import { Board3D } from "./scene/board3d";
import { type Params as Props, useService } from "./service";

/**
 * ダンジョンの画面。8 方向パッドかスワイプで 1 マス移動（敵がいれば向くだけ）、攻撃は攻撃のボタンだけで向いている方向を攻撃、
 * 「向き」かパッドの長押しで向きだけ変え、中央で 1 ターン待つ。ログは盤面に重ねる
 */
export const Dungeon: FC<Props> = ({ seed, onFinish }) => {
  const s = useService({ seed, onFinish });

  if (!s.hud || !s.log || !s.inventory || !s.facing || s.over === undefined)
    return <ActivityIndicator style={styles.loading} />;

  return (
    <View style={styles.root}>
      <Hud {...s.hud} />
      <GestureDetector gesture={s.gesture}>
        <View style={styles.board} onLayout={s.handleBoardLayout}>
          {s.scene && s.effects && (
            <Board3D view={s.scene} effects={s.effects} textures={s.textures} />
          )}
          <LogOverlay {...s.log} />
        </View>
      </GestureDetector>
      <View style={styles.pad}>
        <Controls
          over={s.over}
          turning={s.turning}
          onInventory={s.handleSelectItem}
          onTurn={s.handleTurn}
        />
        <DPad
          disabled={s.over}
          facing={s.facing}
          turning={s.turning}
          onMove={s.handleMove}
          onWait={s.handleWait}
        />
        <Actions
          over={s.over}
          onStairs={s.onStairs ?? false}
          onCommand={s.handleCommand}
        />
      </View>
      {s.inventoryOpen && (
        <Inventory
          {...s.inventory}
          onSelect={s.handleSelectItem}
          onAction={s.handleInventory}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  board: { alignItems: "center", flex: 1, justifyContent: "center" },
  pad: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    justifyContent: "center",
    paddingBottom: 12,
    paddingTop: 4,
  },
  loading: { flex: 1 },
});
