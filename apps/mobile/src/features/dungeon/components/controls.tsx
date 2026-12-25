import type { FC } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

type Props = {
  onStairs: boolean;
  dead: boolean;
  onDescend: () => void;
  onRestart: () => void;
};

/** 階段の上なら「降りる」、力尽きたら「はじめから」を出す。ほかの操作はスワイプとタップ */
export const Controls: FC<Props> = ({
  onStairs,
  dead,
  onDescend,
  onRestart,
}) => (
  <View style={styles.root}>
    {dead ? (
      <Pressable style={styles.button} onPress={onRestart}>
        <Text style={styles.label}>はじめから</Text>
      </Pressable>
    ) : onStairs ? (
      <Pressable style={styles.button} onPress={onDescend}>
        <Text style={styles.label}>階段を降りる</Text>
      </Pressable>
    ) : (
      <Text style={styles.hint}>
        スワイプで移動・攻撃、タップでその場で待つ
      </Text>
    )}
  </View>
);

const styles = StyleSheet.create({
  root: { alignItems: "center", minHeight: 56, justifyContent: "center" },
  button: {
    backgroundColor: "#e0b84f",
    borderRadius: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  label: { color: "#0b0b10", fontSize: 16, fontWeight: "700" },
  hint: { color: "#5b5f73", fontSize: 13 },
});
