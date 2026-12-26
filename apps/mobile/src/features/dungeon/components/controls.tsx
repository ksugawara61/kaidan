import type { FC } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

type Props = {
  onStairs: boolean;
  dead: boolean;
  /** 目標の階の階段を降りて冒険をやり遂げた */
  cleared: boolean;
  onDescend: () => void;
  onRestart: () => void;
};

/** 階段の上なら「降りる」、力尽きたら「はじめから」、目標の階を降りたら「踏破！」を出す。移動・攻撃・待機は 8 方向パッド（移動はスワイプでも） */
export const Controls: FC<Props> = ({
  onStairs,
  dead,
  cleared,
  onDescend,
  onRestart,
}) => (
  <View style={styles.root}>
    {cleared ? (
      <View style={styles.cleared}>
        <Text style={styles.title}>踏破！</Text>
        <Pressable style={styles.button} onPress={onRestart}>
          <Text style={styles.label}>もう一度もぐる</Text>
        </Pressable>
      </View>
    ) : dead ? (
      <Pressable style={styles.button} onPress={onRestart}>
        <Text style={styles.label}>はじめから</Text>
      </Pressable>
    ) : onStairs ? (
      <Pressable style={styles.button} onPress={onDescend}>
        <Text style={styles.label}>階段を降りる</Text>
      </Pressable>
    ) : (
      <Text style={styles.hint}>タップで移動・攻撃、長押しで向きを変える</Text>
    )}
  </View>
);

const styles = StyleSheet.create({
  root: { alignItems: "center", minHeight: 48, justifyContent: "center" },
  button: {
    backgroundColor: "#e0b84f",
    borderRadius: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  label: { color: "#0b0b10", fontSize: 16, fontWeight: "700" },
  cleared: { alignItems: "center", gap: 8 },
  title: { color: "#e0b84f", fontSize: 22, fontWeight: "800" },
  hint: { color: "#5b5f73", fontSize: 13 },
});
