import type { FC } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { GestureDetector } from "react-native-gesture-handler";
import { Controls } from "./components/controls";
import { DPad } from "./components/dpad";
import { Hud } from "./components/hud";
import { Inventory } from "./components/inventory";
import { Board3D } from "./scene/board3d";
import { useService } from "./service";

/** ダンジョンの画面。8 方向パッドかスワイプで 1 マス移動（敵がいれば攻撃）、長押しで向きだけ変え、中央で 1 ターン待つ */
export const Dungeon: FC = () => {
  const {
    scene,
    effects,
    textures,
    gesture,
    hud,
    controls,
    over,
    facing,
    handleBoardLayout,
    handleMove,
    handleFace,
    handleWait,
    handleDescend,
    handleRestart,
    inventory,
    inventoryOpen,
    handleOpenInventory,
    handleCloseInventory,
    handleSelectItem,
    handleItemAction,
  } = useService();

  if (!hud || !controls || !inventory)
    return <ActivityIndicator style={styles.loading} />;

  return (
    <View style={styles.root}>
      <Hud {...hud} />
      <GestureDetector gesture={gesture}>
        <View style={styles.board} onLayout={handleBoardLayout}>
          {scene && effects && (
            <Board3D view={scene} effects={effects} textures={textures} />
          )}
        </View>
      </GestureDetector>
      <Controls
        {...controls}
        onDescend={handleDescend}
        onRestart={handleRestart}
        onInventory={handleOpenInventory}
      />
      <DPad
        disabled={over ?? false}
        facing={facing ?? "down"}
        onMove={handleMove}
        onFace={handleFace}
        onWait={handleWait}
      />
      {inventoryOpen && (
        <Inventory
          {...inventory}
          onSelect={handleSelectItem}
          onAction={handleItemAction}
          onClose={handleCloseInventory}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  board: { alignItems: "center", flex: 1, justifyContent: "center" },
  loading: { flex: 1 },
});
