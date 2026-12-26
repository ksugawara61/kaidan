import type { FC } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

type Props = {
  /** 冒険が終わった（押せなくする） */
  over: boolean;
  /** 向きを変えるだけのモード。パッドを押しても歩かず、その方向を向く */
  turning: boolean;
  /** 持ち物の画面を開く */
  onInventory: () => void;
  /** 向きを変えるだけのモードを切り替える */
  onTurn: () => void;
};

/** パッドの左側。持ち物のボタンと、向きを変えるだけのモードの切り替え */
export const Controls: FC<Props> = ({ over, turning, onInventory, onTurn }) => (
  <View style={[styles.root, over && styles.disabled]}>
    <Pressable
      accessibilityRole="button"
      disabled={over}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      onPress={() => onInventory()}
    >
      <Text style={styles.label}>持ち物</Text>
    </Pressable>
    <Pressable
      accessibilityLabel="向きを変えるだけにする"
      accessibilityRole="switch"
      accessibilityState={{ checked: turning }}
      disabled={over}
      style={({ pressed }) => [
        styles.button,
        turning && styles.turning,
        pressed && styles.pressed,
      ]}
      onPress={onTurn}
    >
      <Text style={[styles.label, turning && styles.turningLabel]}>向き</Text>
    </Pressable>
  </View>
);

const styles = StyleSheet.create({
  root: { gap: 12, justifyContent: "center", width: 76 },
  disabled: { opacity: 0.4 },
  button: {
    alignItems: "center",
    borderColor: "#5b5f73",
    borderRadius: 8,
    borderWidth: 1,
    height: 52,
    justifyContent: "center",
  },
  pressed: { backgroundColor: "#3a3d4d" },
  turning: { backgroundColor: "#7fc8f8", borderColor: "#7fc8f8" },
  label: { color: "#e8e8f0", fontSize: 15, fontWeight: "600" },
  turningLabel: { color: "#0b0b10" },
});
