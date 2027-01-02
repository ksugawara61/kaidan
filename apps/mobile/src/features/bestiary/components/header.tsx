import type { FC } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

type Props = {
  /** 倒した種類の数（「2 / 4 種」） */
  total: string;
  onBack: () => void;
};

/** 討伐図鑑の見出しと、倒した種類の数 */
export const Header: FC<Props> = ({ total, onBack }) => (
  <View style={styles.root}>
    <View style={styles.top}>
      <Pressable accessibilityRole="button" onPress={onBack}>
        <Text style={styles.back}>戻る</Text>
      </Pressable>
      <Text style={styles.title}>討伐図鑑</Text>
      <Text style={styles.total}>{total}</Text>
    </View>
    <Text style={styles.hint}>
      狩るたびに大きさが違う。いちばんの大物を狙う
    </Text>
  </View>
);

const styles = StyleSheet.create({
  root: { alignItems: "stretch", gap: 8, maxWidth: 360, width: "92%" },
  top: { alignItems: "center", flexDirection: "row" },
  back: {
    color: "#e0b84f",
    fontFamily: "DotGothic16",
    fontSize: 16,
    width: 64,
  },
  title: {
    color: "#e8e8f0",
    flex: 1,
    fontFamily: "DotGothic16",
    fontSize: 22,
    textAlign: "center",
  },
  total: {
    color: "#8a8da0",
    fontFamily: "DotGothic16",
    fontSize: 13,
    textAlign: "right",
    width: 64,
  },
  hint: { color: "#8a8da0", fontFamily: "DotGothic16", fontSize: 12 },
});
