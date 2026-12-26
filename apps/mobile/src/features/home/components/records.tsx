import type { FC } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

type Props = {
  /** 1 冒険ごとの説明。新しい順 */
  lines: readonly string[];
  /** その冒険と同じダンジョンにもう一度入る */
  onRetry: (index: number) => void;
  onBack: () => void;
};

/** 冒険の記録の一覧。行を押すと同じダンジョンにもう一度入る */
export const Records: FC<Props> = ({ lines, onRetry, onBack }) => (
  <View style={styles.root}>
    <View style={styles.header}>
      <Text style={styles.title}>冒険の記録</Text>
      <Pressable accessibilityRole="button" onPress={onBack}>
        <Text style={styles.back}>戻る</Text>
      </Pressable>
    </View>
    <Text style={styles.hint}>押すと同じダンジョンにもう一度入る</Text>
    <ScrollView style={styles.list}>
      {lines.length === 0 && <Text style={styles.empty}>まだ記録がない</Text>}
      {lines.map((line, i) => (
        <Pressable
          key={`${i}:${line}`}
          style={styles.row}
          onPress={() => onRetry(i)}
        >
          <Text style={styles.line}>{line}</Text>
        </Pressable>
      ))}
    </ScrollView>
  </View>
);

const styles = StyleSheet.create({
  root: { flex: 1, padding: 16 },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  title: { color: "#e8e8f0", fontFamily: "DotGothic16", fontSize: 20 },
  back: { color: "#e0b84f", fontFamily: "DotGothic16", fontSize: 16 },
  hint: {
    color: "#5b5f73",
    fontFamily: "DotGothic16",
    fontSize: 13,
    marginVertical: 8,
  },
  list: { flex: 1 },
  empty: {
    color: "#9a9db0",
    fontFamily: "DotGothic16",
    marginTop: 24,
    textAlign: "center",
  },
  row: {
    borderBottomColor: "#22232c",
    borderBottomWidth: 1,
    paddingVertical: 12,
  },
  line: { color: "#e8e8f0", fontFamily: "DotGothic16", fontSize: 14 },
});
