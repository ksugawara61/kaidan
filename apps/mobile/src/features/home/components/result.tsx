import type { FC } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

type Props = {
  /** 「踏破！」か「力尽きた」 */
  title: string;
  /** たどり着いた階・倒れた理由・持ち物など */
  lines: readonly string[];
  /** 同じダンジョンにもう一度入る */
  onRetry: () => void;
  onTitle: () => void;
};

/** 冒険が終わったときの結果。盤面の上に重ねて出す */
export const Result: FC<Props> = ({ title, lines, onRetry, onTitle }) => (
  <View style={styles.root}>
    <Text style={styles.title}>{title}</Text>
    <ScrollView style={styles.list}>
      {lines.map((line) => (
        <Text key={line} style={styles.line}>
          {line}
        </Text>
      ))}
    </ScrollView>
    <View style={styles.buttons}>
      <Pressable style={styles.primary} onPress={onRetry}>
        <Text style={styles.primaryLabel}>同じダンジョンにもう一度</Text>
      </Pressable>
      <Pressable style={styles.secondary} onPress={onTitle}>
        <Text style={styles.label}>タイトルへ</Text>
      </Pressable>
    </View>
  </View>
);

const styles = StyleSheet.create({
  root: {
    backgroundColor: "#15161dee",
    borderColor: "#5b5f73",
    borderRadius: 12,
    borderWidth: 1,
    gap: 12,
    left: 16,
    maxHeight: "70%",
    padding: 20,
    position: "absolute",
    right: 16,
    top: "15%",
  },
  title: {
    color: "#e0b84f",
    fontFamily: "DotGothic16",
    fontSize: 26,
    textAlign: "center",
  },
  list: { flexGrow: 0 },
  line: {
    color: "#e8e8f0",
    fontFamily: "DotGothic16",
    fontSize: 15,
    lineHeight: 24,
  },
  buttons: { gap: 10 },
  primary: {
    alignItems: "center",
    backgroundColor: "#e0b84f",
    borderRadius: 8,
    paddingVertical: 12,
  },
  primaryLabel: { color: "#0b0b10", fontFamily: "DotGothic16", fontSize: 16 },
  secondary: {
    alignItems: "center",
    borderColor: "#5b5f73",
    borderRadius: 8,
    borderWidth: 1,
    paddingVertical: 10,
  },
  label: { color: "#e8e8f0", fontFamily: "DotGothic16", fontSize: 15 },
});
