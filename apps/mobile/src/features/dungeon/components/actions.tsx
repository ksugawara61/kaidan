import type { FC } from "react";
import { StyleSheet, View } from "react-native";
import { GameButton } from "./game-button";

type Props = {
  /** 冒険が終わった（押せなくする） */
  over: boolean;
  /** 足元。stairs なら「降りる」、item なら「拾う」を出す */
  spot: "stairs" | "item" | "none";
  /** attack は向いている方向を攻撃し（歩かない）、descend は階段を降り、pickup は足元の道具を拾う */
  onCommand: (type: "attack" | "descend" | "pickup") => void;
};

/**
 * 右下の攻撃のボタンと、階段の上なら「降りる」、足元に道具があれば「拾う」。
 * その場所はどちらでもなくても空けておき、出ても攻撃のボタンがずれないようにする
 */
export const Actions: FC<Props> = ({ over, spot, onCommand }) => (
  <View style={[styles.root, over && styles.disabled]}>
    <View style={styles.slot}>
      {spot === "stairs" && !over && (
        <GameButton
          label="降りる"
          accessibilityLabel="降りる"
          size={40}
          wide
          tone="gold"
          active={false}
          disabled={false}
          fontSize={16}
          onPress={() => onCommand("descend")}
        />
      )}
      {spot === "item" && !over && (
        <GameButton
          label="拾う"
          accessibilityLabel="拾う"
          size={40}
          wide
          tone="gold"
          active={false}
          disabled={false}
          fontSize={16}
          onPress={() => onCommand("pickup")}
        />
      )}
    </View>
    <GameButton
      label="攻撃"
      accessibilityLabel="向いている方向を攻撃する"
      size={80}
      wide={false}
      tone="attack"
      active={false}
      disabled={over}
      fontSize={20}
      onPress={() => onCommand("attack")}
    />
  </View>
);

const styles = StyleSheet.create({
  root: { alignItems: "flex-end", gap: 6 },
  disabled: { opacity: 0.4 },
  slot: {
    alignItems: "flex-end",
    height: 44,
    justifyContent: "center",
    width: 80,
  },
});
