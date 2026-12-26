import type { FC } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

type Props = {
  /** 冒険が終わった（押せなくする） */
  over: boolean;
  onStairs: boolean;
  /** attack は向いている方向を攻撃し（歩かない）、descend は階段を降りる */
  onCommand: (type: "attack" | "descend") => void;
};

/**
 * パッドの右側。攻撃のボタンと、階段の上なら「降りる」。
 * 「降りる」の場所は階段の上でなくても空けておき、出ても攻撃のボタンがずれないようにする
 */
export const Actions: FC<Props> = ({ over, onStairs, onCommand }) => (
  <View style={[styles.root, over && styles.disabled]}>
    <View style={styles.slot}>
      {onStairs && !over && (
        <Pressable
          accessibilityRole="button"
          style={({ pressed }) => [styles.descend, pressed && styles.pressed]}
          onPress={() => onCommand("descend")}
        >
          <Text style={styles.descendLabel}>降りる</Text>
        </Pressable>
      )}
    </View>
    <Pressable
      accessibilityLabel="向いている方向を攻撃する"
      accessibilityRole="button"
      disabled={over}
      style={({ pressed }) => [styles.attack, pressed && styles.pressed]}
      onPress={() => onCommand("attack")}
    >
      <Text style={styles.attackLabel}>攻撃</Text>
    </Pressable>
  </View>
);

const styles = StyleSheet.create({
  root: { alignItems: "center", gap: 12, justifyContent: "center", width: 76 },
  disabled: { opacity: 0.4 },
  slot: { height: 40, justifyContent: "center", width: 76 },
  descend: {
    alignItems: "center",
    backgroundColor: "#e0b84f",
    borderRadius: 8,
    height: 40,
    justifyContent: "center",
  },
  descendLabel: { color: "#0b0b10", fontSize: 15, fontWeight: "700" },
  attack: {
    alignItems: "center",
    backgroundColor: "#b8453a",
    borderRadius: 38,
    height: 76,
    justifyContent: "center",
    width: 76,
  },
  attackLabel: { color: "#fff4ee", fontSize: 18, fontWeight: "700" },
  pressed: { opacity: 0.7 },
});
