import type { FC } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

type Props = {
  /** 冒険が終わった（押せなくする） */
  over: boolean;
  /** 足元。stairs なら「降りる」、item なら「拾う」を出す */
  spot: "stairs" | "item" | "none";
  /** attack は向いている方向を攻撃し（歩かない）、descend は階段を降り、pickup は足元の道具を拾う */
  onCommand: (type: "attack" | "descend" | "pickup") => void;
};

/**
 * パッドの右側。攻撃のボタンと、階段の上なら「降りる」、足元に道具があれば「拾う」。
 * その場所はどちらでもなくても空けておき、出ても攻撃のボタンがずれないようにする
 */
export const Actions: FC<Props> = ({ over, spot, onCommand }) => (
  <View style={[styles.root, over && styles.disabled]}>
    <View style={styles.slot}>
      {spot === "stairs" && !over && (
        <Pressable
          accessibilityRole="button"
          style={({ pressed }) => [styles.descend, pressed && styles.pressed]}
          onPress={() => onCommand("descend")}
        >
          <Text style={styles.descendLabel}>降りる</Text>
        </Pressable>
      )}
      {spot === "item" && !over && (
        <Pressable
          accessibilityRole="button"
          style={({ pressed }) => [styles.pickup, pressed && styles.pressed]}
          onPress={() => onCommand("pickup")}
        >
          <Text style={styles.pickupLabel}>拾う</Text>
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
  pickup: {
    alignItems: "center",
    borderColor: "#e0b84f",
    borderRadius: 8,
    borderWidth: 1,
    height: 40,
    justifyContent: "center",
  },
  pickupLabel: { color: "#e0b84f", fontSize: 15, fontWeight: "700" },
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
