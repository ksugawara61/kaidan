import type { FC } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

type Props = {
  /** ダンジョンの名前 */
  names: readonly string[];
  /** ダンジョンの深さと説明（names と同じ並び） */
  lines: readonly string[];
  /** その行の前に立てる級の見出し。空なら立てない（names と同じ並び） */
  headings: readonly string[];
  /** 並びの i 番目のダンジョンに入る職業を選ぶ */
  onPick: (index: number) => void;
  onBack: () => void;
};

/**
 * 冒険に出る前にダンジョンを選ぶ画面。最下階の大部屋で待つボスを倒すと冒険をやり遂げる。
 * 級の見出しで区切り、並びが画面に収まらなければスクロールする
 */
export const Dungeons: FC<Props> = ({
  names,
  lines,
  headings,
  onPick,
  onBack,
}) => (
  <View style={styles.root}>
    <Text style={styles.title}>ダンジョンを選ぶ</Text>
    <Text style={styles.hint}>最下階のボスを倒すと踏破</Text>
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.list}
      showsVerticalScrollIndicator={false}
    >
      {names.map((name, i) => (
        <View key={name} style={styles.item}>
          {headings[i] ? (
            <Text accessibilityRole="header" style={styles.tier}>
              {headings[i]}
            </Text>
          ) : undefined}
          <Pressable
            accessibilityRole="button"
            style={styles.row}
            onPress={() => onPick(i)}
          >
            <Text style={styles.name}>{name}</Text>
            <Text style={styles.line}>{lines[i]}</Text>
          </Pressable>
        </View>
      ))}
    </ScrollView>
    <Pressable accessibilityRole="button" onPress={onBack}>
      <Text style={styles.back}>戻る</Text>
    </Pressable>
  </View>
);

const styles = StyleSheet.create({
  root: {
    alignItems: "center",
    flex: 1,
    gap: 12,
    justifyContent: "center",
    paddingVertical: 24,
  },
  title: { color: "#e8e8f0", fontFamily: "DotGothic16", fontSize: 22 },
  hint: { color: "#5b5f73", fontFamily: "DotGothic16", fontSize: 13 },
  // 並びが短いときは中身の高さに縮み、長いときは残りの高さでスクロールする
  scroll: { flexGrow: 0, maxWidth: 340, width: "90%" },
  list: { alignItems: "stretch", gap: 10 },
  item: { gap: 6 },
  tier: {
    color: "#8a8fa6",
    fontFamily: "DotGothic16",
    fontSize: 14,
    marginTop: 4,
  },
  row: {
    borderColor: "#5b5f73",
    borderRadius: 8,
    borderWidth: 1,
    gap: 4,
    paddingHorizontal: 12,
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
