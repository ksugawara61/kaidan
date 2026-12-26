import type { FC } from "react";
import { Pressable, StyleSheet, Text } from "react-native";

type Props = {
  label: string;
  accessibilityLabel: string;
  /** プレイヤーが向いている方向のボタン */
  active: boolean;
  /** 向きを変えるだけのモード（押しても歩かない） */
  turning: boolean;
  disabled: boolean;
  onPress: () => void;
  /** 長押し。渡さなければ長押しも普通の押下になる */
  onLongPress?: () => void;
};

/** 8 方向パッドの 1 つのボタン */
export const DPadKey: FC<Props> = ({
  label,
  accessibilityLabel,
  active,
  turning,
  disabled,
  onPress,
  onLongPress,
}) => (
  <Pressable
    accessibilityLabel={accessibilityLabel}
    accessibilityRole="button"
    disabled={disabled}
    style={({ pressed }) => [
      styles.key,
      turning && styles.turning,
      active && styles.active,
      pressed && styles.pressed,
    ]}
    onPress={onPress}
    onLongPress={onLongPress}
  >
    <Text style={styles.label}>{label}</Text>
  </Pressable>
);

const KEY_SIZE = 52;

const styles = StyleSheet.create({
  key: {
    alignItems: "center",
    backgroundColor: "#2b2d3a",
    borderRadius: 10,
    height: KEY_SIZE,
    justifyContent: "center",
    width: KEY_SIZE,
  },
  turning: { backgroundColor: "#24465c" },
  active: { borderColor: "#e0b84f", borderWidth: 2 },
  pressed: { backgroundColor: "#5b5f73" },
  label: { color: "#e8e8f0", fontSize: 18, fontWeight: "600" },
});
