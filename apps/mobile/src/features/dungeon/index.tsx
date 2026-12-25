import type { FC } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { Board } from "./components/board";
import { Controls } from "./components/controls";
import { Hud } from "./components/hud";
import { useService } from "./service";
import { swipeToDir } from "./transform";

/** ダンジョンの画面。スワイプで 1 マス移動（敵がいれば攻撃）、タップで 1 ターン待つ */
export const Dungeon: FC = () => {
  const {
    state,
    onStairs,
    handleMove,
    handleWait,
    handleDescend,
    handleRestart,
  } = useService();
  const { width } = useWindowDimensions();

  const pan = Gesture.Pan()
    .runOnJS(true)
    .onEnd((e) => {
      const dir = swipeToDir(e.translationX, e.translationY);
      if (dir) handleMove(dir);
    });
  const tap = Gesture.Tap().runOnJS(true).onEnd(handleWait);

  if (!state) return <ActivityIndicator style={styles.loading} />;

  return (
    <View style={styles.root}>
      <Hud
        depth={state.depth}
        turn={state.turn}
        hp={state.player.hp}
        maxHp={state.player.maxHp}
        log={state.log}
      />
      <GestureDetector gesture={Gesture.Exclusive(pan, tap)}>
        <View style={styles.board}>
          <Board
            map={state.map}
            visible={state.visible}
            explored={state.explored}
            player={state.player.pos}
            enemies={state.enemies}
            width={width}
          />
        </View>
      </GestureDetector>
      <Controls
        onStairs={onStairs}
        dead={state.status === "dead"}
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
