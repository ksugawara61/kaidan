import type { FC } from "react";
import { StyleSheet, View } from "react-native";
import { DPadKey } from "./dpad-key";

type Props = {
  /** 力尽きたあとは押せなくする */
  disabled: boolean;
  onUp: () => void;
  onDown: () => void;
  onLeft: () => void;
  onRight: () => void;
  /** 中央のボタン。その場で 1 ターン待つ */
  onWait: () => void;
};

/** 画面上の十字キー。押した向きに 1 マス進み（敵がいれば攻撃）、中央でその場で待つ */
export const DPad: FC<Props> = ({
  disabled,
  onUp,
  onDown,
  onLeft,
  onRight,
  onWait,
}) => (
  <View style={[styles.root, disabled && styles.disabled]}>
    <DPadKey
      label="▲"
      accessibilityLabel="上へ"
      disabled={disabled}
      onPress={onUp}
    />
    <View style={styles.row}>
      <DPadKey
        label="◀"
        accessibilityLabel="左へ"
        disabled={disabled}
        onPress={onLeft}
      />
      <DPadKey
        label="待つ"
        accessibilityLabel="その場で待つ"
        disabled={disabled}
        onPress={onWait}
      />
      <DPadKey
        label="▶"
        accessibilityLabel="右へ"
        disabled={disabled}
        onPress={onRight}
      />
    </View>
    <DPadKey
      label="▼"
      accessibilityLabel="下へ"
      disabled={disabled}
      onPress={onDown}
    />
  </View>
);

const styles = StyleSheet.create({
  root: { alignItems: "center", gap: 4, paddingBottom: 12, paddingTop: 4 },
  disabled: { opacity: 0.4 },
  row: { flexDirection: "row", gap: 4 },
});
