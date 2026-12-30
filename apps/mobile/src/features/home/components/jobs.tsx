import type { FC } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { JobPortrait } from "./job-portrait";

type Props = {
  /** 職業（姿の絵を選ぶ） */
  jobs: readonly ("swordsman" | "warrior" | "mage" | "priest")[];
  /** 職業の名前（jobs と同じ並び） */
  names: readonly string[];
  /** 職業の説明と覚える技（names と同じ並び） */
  lines: readonly string[];
  /** 並びの i 番目の職業で冒険に出る */
  onPick: (index: number) => void;
  onBack: () => void;
};

/** 冒険に出る前に職業を選ぶ画面。職業は冒険のあいだ変わらない */
export const Jobs: FC<Props> = ({ jobs, names, lines, onPick, onBack }) => (
  <View style={styles.root}>
    <Text style={styles.title}>職業を選ぶ</Text>
    <Text style={styles.hint}>冒険のあいだは変えられない</Text>
    <View style={styles.list}>
      {jobs.map((job, i) => (
        <Pressable
          key={job}
          accessibilityRole="button"
          style={styles.row}
          onPress={() => onPick(i)}
        >
          <JobPortrait job={job} size={64} />
          <View style={styles.text}>
            <Text style={styles.name}>{names[i]}</Text>
            <Text style={styles.line}>{lines[i]}</Text>
          </View>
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
    alignItems: "center",
    borderColor: "#5b5f73",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  text: { flex: 1, gap: 4 },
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
