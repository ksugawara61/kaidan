import type { FC } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

type Props = {
  /** 「魔法使いの技（満腹度 46）」 */
  title: string;
  /** 「火の玉（満腹度 4）」。覚えた順 */
  names: readonly string[];
  /** 技の説明（names と同じ並び） */
  lines: readonly string[];
  /** 満腹度が足りて今使えるか（names と同じ並び） */
  usable: readonly boolean[];
  /** i 番目の技を使う */
  onUse: (index: number) => void;
  onClose: () => void;
};

/** 技の画面。押すと満腹度を使ってその技を使う。満腹度が足りない技は押せない */
export const Skills: FC<Props> = ({
  title,
  names,
  lines,
  usable,
  onUse,
  onClose,
}) => (
  <View style={styles.root}>
    <View style={styles.header}>
      <Text style={styles.title}>{title}</Text>
      <Pressable accessibilityRole="button" onPress={onClose}>
        <Text style={styles.close}>閉じる</Text>
      </Pressable>
    </View>
    <ScrollView style={styles.list}>
      {names.map((name, i) => (
        <Pressable
          key={name}
          accessibilityRole="button"
          disabled={!usable[i]}
          style={[styles.row, !usable[i] && styles.unusable]}
          onPress={() => onUse(i)}
        >
          <Text style={styles.name}>{name}</Text>
          <Text style={styles.line}>{lines[i]}</Text>
        </Pressable>
      ))}
    </ScrollView>
  </View>
);

const styles = StyleSheet.create({
  // 持ち物の画面（components/inventory.tsx）と同じ枠。画面いっぱいに開く
  root: {
    backgroundColor: "rgba(20, 24, 58, 0.97)",
    borderColor: "#e9e2c8",
    borderRadius: 6,
    borderWidth: 2,
    bottom: 8,
    left: 8,
    outlineColor: "#000000",
    outlineStyle: "solid",
    outlineWidth: 2,
    padding: 12,
    position: "absolute",
    right: 8,
    top: 8,
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  title: { color: "#e8e8f0", fontFamily: "DotGothic16", fontSize: 17 },
  close: {
    color: "#7fc8f8",
    fontFamily: "DotGothic16",
    fontSize: 15,
    padding: 4,
  },
  list: { flex: 1 },
  row: {
    borderBottomColor: "rgba(233, 226, 200, 0.2)",
    borderBottomWidth: 1,
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 10,
  },
  unusable: { opacity: 0.4 },
  name: { color: "#e0b84f", fontFamily: "DotGothic16", fontSize: 16 },
  line: { color: "#c8cad6", fontFamily: "DotGothic16", fontSize: 13 },
});
