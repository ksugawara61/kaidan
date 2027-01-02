import type { FC } from "react";
import { StyleSheet, View } from "react-native";
import { GameText } from "./game-text";

type Props = {
  /** 出す文（研いでいる 3 / 5・研ぐ手が止まった など） */
  text: string;
};

/**
 * プレイヤーの頭の上に重ねる、何手もかかる行動の途中の様子。カメラはプレイヤーを盤面の真ん中に映すので、
 * 盤面の真ん中より少し上に置く。触れても下の盤面のスワイプを邪魔しない
 */
export const WorkBadge: FC<Props> = ({ text }) => (
  <View style={styles.root}>
    <View style={styles.badge}>
      <GameText size={12} color="#f4f1e6">
        {text}
      </GameText>
    </View>
  </View>
);

const styles = StyleSheet.create({
  root: {
    alignItems: "center",
    bottom: "61%",
    left: 0,
    pointerEvents: "none",
    position: "absolute",
    right: 0,
  },
  badge: {
    backgroundColor: "rgba(12, 10, 24, 0.82)",
    borderColor: "#c8b27a",
    borderRadius: 3,
    borderWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
});
