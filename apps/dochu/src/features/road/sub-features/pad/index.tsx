import type { FC } from "react";
import { StyleSheet, View } from "react-native";
import { PadButton } from "../../components/pad-button";
import { type Params as Props, useService } from "./service";

/** 左下に左右、右下に投げる・斬る・跳ぶ。面に重ね、ボタンのない所は触れても何も起きない */
export const Pad: FC<Props> = (props) => {
  const { gestures, pressed } = useService(props);

  return (
    <View style={styles.root}>
      <View style={styles.side}>
        <PadButton label="◀" pressed={pressed.left} gesture={gestures.left} />
        <PadButton label="▶" pressed={pressed.right} gesture={gestures.right} />
      </View>
      <View style={styles.side}>
        <PadButton
          label="投"
          size={56}
          pressed={pressed.throw}
          gesture={gestures.throw}
        />
        <PadButton
          label="斬"
          size={56}
          pressed={pressed.attack}
          gesture={gestures.attack}
        />
        <PadButton
          label="跳"
          size={72}
          pressed={pressed.jump}
          gesture={gestures.jump}
        />
      </View>
    </View>
  );
};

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
