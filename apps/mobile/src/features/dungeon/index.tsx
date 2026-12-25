import type { FC } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { GestureDetector } from "react-native-gesture-handler";
import { Board } from "./components/board";
import { Controls } from "./components/controls";
import { Hud } from "./components/hud";
import { useService } from "./service";

/** ダンジョンの画面。スワイプで 1 マス移動（敵がいれば攻撃）、タップで 1 ターン待つ */
export const Dungeon: FC = () => {
  const {
    board,
    sprites,
    gesture,
    hud,
    onStairs,
    dead,
    handleDescend,
    handleRestart,
  } = useService();

  if (!board || !hud) return <ActivityIndicator style={styles.loading} />;

  return (
    <View style={styles.root}>
      <Hud {...hud} />
      <GestureDetector gesture={gesture}>
        <View style={styles.board}>
          <Board view={board} sprites={sprites} />
        </View>
      </GestureDetector>
      <Controls
        onStairs={onStairs}
        dead={dead}
        onDescend={handleDescend}
        onRestart={handleRestart}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  board: { alignItems: "center", flex: 1, justifyContent: "center" },
  loading: { flex: 1 },
});
