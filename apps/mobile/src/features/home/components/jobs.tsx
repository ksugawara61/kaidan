import type { FC } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

type Props = {
  /** 職業の名前 */
  names: readonly string[];
  /** 職業の説明と覚える技（names と同じ並び） */
  lines: readonly string[];
  /** 並びの i 番目の職業で冒険に出る */
  onPick: (index: number) => void;
  onBack: () => void;
};

/** 冒険に出る前に職業を選ぶ画面。職業は冒険のあいだ変わらない */
export const Jobs: FC<Props> = ({ names, lines, onPick, onBack }) => (
  <View style={styles.root}>
    <Text style={styles.title}>職業を選ぶ</Text>
    <Text style={styles.hint}>冒険のあいだは変えられない</Text>
    <View style={styles.list}>
      {names.map((name, i) => (
        <Pressable
          key={name}
          accessibilityRole="button"
          style={styles.row}
          onPress={() => onPick(i)}
        >
          <Text style={styles.name}>{name}</Text>
          <Text style={styles.line}>{lines[i]}</Text>
        </Pressable>
      ))}
    </View>
    <Pressable accessibilityRole="button" onPress={onBack}>
      <Text style={styles.back}>戻る</Text>
    </Pressable>
  </View>
);

const styles = StyleSheet.create({
  root: { alignItems: "center", flex: 1, gap: 12, justifyContent: "center" },
  title: { color: "#e8e8f0", fontFamily: "DotGothic16", fontSize: 22 },
  hint: { color: "#5b5f73", fontFamily: "DotGothic16", fontSize: 13 },
  list: { alignItems: "stretch", gap: 10, maxWidth: 340, width: "90%" },
  row: {
    borderColor: "#5b5f73",
    borderRadius: 8,
    borderWidth: 1,
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  name: { color: "#e0b84f", fontFamily: "DotGothic16", fontSize: 18 },
  line: {
    color: "#c8cad6",
    fontFamily: "DotGothic16",
    fontSize: 13,
    lineHeight: 19,
  },
  back: {
    color: "#e0b84f",
    fontFamily: "DotGothic16",
    fontSize: 16,
    marginTop: 8,
  },
});
