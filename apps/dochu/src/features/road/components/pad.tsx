import type { Input } from "@kaidan/dochu-core";
import type { FC } from "react";
import { StyleSheet, View } from "react-native";
import { PadButton } from "./pad-button";

type Props = { onKey: (key: keyof Input, down: boolean) => void };

/** 左下に左右、右下に斬る・投げる・跳ぶ。盤面に重ね、ボタンのない所は触れても何も起きない */
export const Pad: FC<Props> = ({ onKey }) => (
  <View style={styles.root}>
    <View style={styles.side}>
      <PadButton label="◀" onPress={(down) => onKey("left", down)} />
      <PadButton label="▶" onPress={(down) => onKey("right", down)} />
    </View>
    <View style={styles.side}>
      <PadButton
        label="投"
        size={56}
        onPress={(down) => onKey("throw", down)}
      />
      <PadButton
        label="斬"
        size={56}
        onPress={(down) => onKey("attack", down)}
      />
      <PadButton label="跳" size={72} onPress={(down) => onKey("jump", down)} />
    </View>
  </View>
);

const styles = StyleSheet.create({
  root: {
    bottom: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    left: 16,
    pointerEvents: "box-none",
    position: "absolute",
    right: 16,
  },
  side: { alignItems: "flex-end", flexDirection: "row", gap: 14 },
});
