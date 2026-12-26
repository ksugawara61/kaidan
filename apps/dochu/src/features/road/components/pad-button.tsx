import type { FC } from "react";
import { Pressable, StyleSheet, Text } from "react-native";

type Props = { label: string; size?: number; onPress: (down: boolean) => void };

/** 押している間だけ効く半透明の丸いボタン。押した瞬間と離した瞬間を伝える */
export const PadButton: FC<Props> = ({ label, size = 64, onPress }) => (
  <Pressable
    accessibilityLabel={label}
    style={({ pressed }) => [
      styles.button,
      { borderRadius: size / 2, height: size, width: size },
      pressed && styles.pressed,
    ]}
    onPressIn={() => onPress(true)}
    onPressOut={() => onPress(false)}
  >
    <Text style={styles.label}>{label}</Text>
  </Pressable>
);

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    backgroundColor: "rgba(255, 246, 224, 0.18)",
    borderColor: "rgba(255, 246, 224, 0.5)",
    borderWidth: 2,
    justifyContent: "center",
  },
  pressed: { backgroundColor: "rgba(255, 246, 224, 0.42)" },
  label: { color: "#fff6e0", fontFamily: "DotGothic16", fontSize: 22 },
});
