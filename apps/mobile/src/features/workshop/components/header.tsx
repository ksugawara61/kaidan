import type { FC } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

type Props = {
  /** 倉庫の素材（「岩角 ×2」の並び） */
  materials: readonly string[];
  onBack: () => void;
};

/** 工房の見出しと、倉庫の素材の一覧 */
export const Header: FC<Props> = ({ materials, onBack }) => (
  <View style={styles.root}>
    <View style={styles.top}>
      <Pressable accessibilityRole="button" onPress={onBack}>
        <Text style={styles.back}>戻る</Text>
      </Pressable>
      <Text style={styles.title}>工房</Text>
      <View style={styles.spacer} />
    </View>
    <Text style={styles.hint}>
      武器と盾を 1 つずつ持ち込める。倒れてもなくならない
    </Text>
    <View style={styles.box}>
      <Text style={styles.caption}>持ち帰った素材</Text>
      <Text style={styles.materials}>{materials.join("　")}</Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  root: { alignItems: "stretch", gap: 8, maxWidth: 360, width: "92%" },
  top: { alignItems: "center", flexDirection: "row" },
  back: {
    color: "#e0b84f",
    fontFamily: "DotGothic16",
    fontSize: 16,
    width: 48,
  },
  title: {
    color: "#e8e8f0",
    flex: 1,
    fontFamily: "DotGothic16",
    fontSize: 22,
    textAlign: "center",
  },
  spacer: { width: 48 },
  hint: { color: "#8a8da0", fontFamily: "DotGothic16", fontSize: 12 },
  box: {
    backgroundColor: "#15161d",
    borderColor: "#3a3c48",
    borderRadius: 8,
    borderWidth: 1,
    gap: 4,
    padding: 10,
  },
  caption: { color: "#8a8da0", fontFamily: "DotGothic16", fontSize: 12 },
  materials: {
    color: "#e8e8f0",
    fontFamily: "DotGothic16",
    fontSize: 14,
    lineHeight: 22,
  },
});
