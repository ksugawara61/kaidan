import type { FC } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

type Props = { cleared: boolean; score: string; onRestart: () => void };

/** 面の終わり。鳥居をくぐったら「道中 踏破」、倒れたら「無念」。もう一度遊べる */
export const Result: FC<Props> = ({ cleared, score, onRestart }) => (
  <View style={styles.root}>
    <Text style={styles.title}>{cleared ? "道中 踏破" : "無念…"}</Text>
    <Text style={styles.score}>{`両 ${score}`}</Text>
    <Pressable
      accessibilityRole="button"
      style={styles.button}
      onPress={onRestart}
    >
      <Text style={styles.label}>もう一度</Text>
    </Pressable>
  </View>
);

const styles = StyleSheet.create({
  root: {
    alignItems: "center",
    backgroundColor: "rgba(18, 12, 22, 0.6)",
    gap: 12,
    inset: 0,
    justifyContent: "center",
    position: "absolute",
  },
  title: { color: "#fff2c8", fontFamily: "DotGothic16", fontSize: 40 },
  score: { color: "#f0c060", fontFamily: "DotGothic16", fontSize: 22 },
  button: {
    backgroundColor: "#8c2028",
    borderColor: "#fff2c8",
    borderRadius: 6,
    borderWidth: 2,
    paddingHorizontal: 24,
    paddingVertical: 8,
  },
  label: { color: "#fff2c8", fontFamily: "DotGothic16", fontSize: 20 },
});
