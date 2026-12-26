import type { FC } from "react";
import { StyleSheet, Text, View } from "react-native";
import {
  type GestureType,
  GestureDetector,
} from "react-native-gesture-handler";

type Props = {
  label: string;
  size?: number;
  pressed: boolean;
  gesture: GestureType;
};

/** 押している間だけ効く半透明の丸いボタン。触れ始めと離しは gesture が受ける（ほかのボタンと同時に押せる） */
export const PadButton: FC<Props> = ({
  label,
  size = 64,
  pressed,
  gesture,
}) => (
  <GestureDetector gesture={gesture}>
    <View
      accessibilityLabel={label}
      style={[
        styles.button,
        { borderRadius: size / 2, height: size, width: size },
        pressed && styles.pressed,
      ]}
    >
      <Text style={styles.label}>{label}</Text>
    </View>
  </GestureDetector>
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
  label: {
    color: "#fff6e0",
    fontFamily: "DotGothic16",
    fontSize: 22,
    userSelect: "none",
  },
});
