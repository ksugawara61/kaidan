import type { FC } from "react";
import { Pressable, StyleSheet, Text } from "react-native";

type Props = {
  label: string;
  accessibilityLabel: string;
  disabled: boolean;
  onPress: () => void;
};

/** 十字キーの 1 つのボタン */
export const DPadKey: FC<Props> = ({
  label,
  accessibilityLabel,
  disabled,
  onPress,
}) => (
  <Pressable
    accessibilityLabel={accessibilityLabel}
    accessibilityRole="button"
    disabled={disabled}
    style={({ pressed }) => [styles.key, pressed && styles.pressed]}
    onPress={onPress}
  >
    <Text style={styles.label}>{label}</Text>
  </Pressable>
);

const KEY_SIZE = 56;

const styles = StyleSheet.create({
  key: {
    alignItems: "center",
    backgroundColor: "#2b2d3a",
    borderRadius: 10,
    height: KEY_SIZE,
    justifyContent: "center",
    width: KEY_SIZE,
  },
  pressed: { backgroundColor: "#5b5f73" },
  label: { color: "#e8e8f0", fontSize: 18, fontWeight: "600" },
});
