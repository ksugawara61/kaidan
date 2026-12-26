import type { FC } from "react";
import { StyleSheet, View } from "react-native";
import { Hud } from "./components/hud";
import { Result } from "./components/result";
import { useService } from "./service";
import { Pad } from "./sub-features/pad";
import { Scene } from "./sub-features/scene";

/**
 * 道中の 1 面。左右で走り、跳ぶ・斬る（刀）・投げる（手裏剣）で化け狸を退け、小判を拾いながら鳥居を目指す。
 * 面は画面の高さいっぱいに拡大し、体力と点・ボタンを重ねる
 */
export const Road: FC = () => {
  const s = useService();

  return (
    <View style={styles.root} onLayout={s.handleLayout}>
      {s.scene && <Scene {...s.scene} />}
      <Hud {...s.hud} />
      <Pad onKey={s.handleKey} />
      {s.hud.status !== "playing" && (
        <Result
          cleared={s.hud.status === "cleared"}
          score={s.hud.score}
          onRestart={s.handleRestart}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
});
