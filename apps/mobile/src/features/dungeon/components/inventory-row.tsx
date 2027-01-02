import type { FC } from "react";
import { Pressable, StyleSheet, Text } from "react-native";

type Props = {
  name: string;
  /** 選んでいる行 */
  selected: boolean;
  onPress: () => void;
};

/** 持ち物の 1 行（道具だけ。装備は上の装備の欄に出す） */
export const InventoryRow: FC<Props> = ({ name, selected, onPress }) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={name}
    style={[styles.row, selected && styles.selected]}
    onPress={onPress}
  >
    <Text style={styles.name}>{name}</Text>
  </Pressable>
);

const styles = StyleSheet.create({
  row: {
    alignItems: "center",
    borderRadius: 6,
    flexDirection: "row",
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  selected: { backgroundColor: "rgba(233, 226, 200, 0.16)" },
  name: { color: "#e8e8f0", fontFamily: "DotGothic16", fontSize: 15 },
});
