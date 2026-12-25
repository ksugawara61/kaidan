import type { FC } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

type Props = {
  /** 今の盤面が HD-2D 風（three.js）か。false なら真上から見た 2D（Skia） */
  hd2d: boolean;
  onToggle: () => void;
};

/** 盤面の描き方を、真上から見た 2D（Skia）と斜めから見た HD-2D 風（three.js）で切り替える */
export const RendererToggle: FC<Props> = ({ hd2d, onToggle }) => (
  <View style={styles.root}>
    <Pressable style={styles.button} onPress={onToggle}>
      <Text style={styles.label}>
        {hd2d ? "見た目: HD-2D 風 → 2D" : "見た目: 2D → HD-2D 風"}
      </Text>
    </Pressable>
  </View>
);

const styles = StyleSheet.create({
  root: { alignItems: "flex-end", paddingHorizontal: 12 },
  button: {
    borderColor: "#5b5f73",
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  label: { color: "#c8cad8", fontSize: 12 },
});
