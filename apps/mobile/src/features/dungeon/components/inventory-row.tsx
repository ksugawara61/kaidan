import type { FC } from "react";
import { Pressable, StyleSheet, Text } from "react-native";

type Props = {
  name: string;
  /** 装備している武器・盾 */
  equipped: boolean;
  /** 選んでいる行 */
  selected: boolean;
  onPress: () => void;
};

/** 持ち物の 1 行。装備中には「E」を付ける */
export const InventoryRow: FC<Props> = ({
  name,
  equipped,
  selected,
  onPress,
}) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={equipped ? `${name}（装備中）` : name}
    style={[styles.row, selected && styles.selected]}
    onPress={onPress}
  >
    <Text style={styles.mark}>{equipped ? "E" : ""}</Text>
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
  mark: {
    color: "#e0b84f",
    fontFamily: "DotGothic16",
    fontSize: 13,
    width: 12,
  },
  name: { color: "#e8e8f0", fontFamily: "DotGothic16", fontSize: 15 },
});
