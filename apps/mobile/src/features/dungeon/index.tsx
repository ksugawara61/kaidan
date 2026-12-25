import type { FC } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { GestureDetector } from "react-native-gesture-handler";
import { Controls } from "./components/controls";
import { DPad } from "./components/dpad";
import { Hud } from "./components/hud";
import { Board3D } from "./scene/board3d";
import { useService } from "./service";

/** ダンジョンの画面。十字キーかスワイプで 1 マス移動（敵がいれば攻撃）、十字キーの中央で 1 ターン待つ */
export const Dungeon: FC = () => {
  const {
    scene,
    effects,
    textures,
    gesture,
    hud,
    onStairs,
    dead,
    handleBoardLayout,
    handleUp,
    handleDown,
    handleLeft,
    handleRight,
    handleWait,
    handleDescend,
    handleRestart,
  } = useService();

  if (!hud) return <ActivityIndicator style={styles.loading} />;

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
        onStairs={onStairs}
        dead={dead}
        onDescend={handleDescend}
        onRestart={handleRestart}
      />
      <DPad
        disabled={dead}
        onUp={handleUp}
        onDown={handleDown}
        onLeft={handleLeft}
        onRight={handleRight}
        onWait={handleWait}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  board: { alignItems: "center", flex: 1, justifyContent: "center" },
  loading: { flex: 1 },
});
