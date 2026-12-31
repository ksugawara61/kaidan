import type { FC } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

type Props = {
  name: string;
  /** 「攻撃 +4」 */
  stat: string;
  effect: string;
  /** 「素材: 岩角 ×2、獣の骨 ×2」 */
  recipe: string;
  /** ボタンの文字（作る・持っていく・外す） */
  button: string;
  /** ボタンを押せる（作れるか、持っている） */
  enabled: boolean;
  /** 持ち込み中 */
  chosen: boolean;
  onPress: () => void;
};

/** 工房の装備 1 つ。名前・強さ・効果・作る素材と、作る（持ち込む）ボタン */
export const GearRow: FC<Props> = ({
  name,
  stat,
  effect,
  recipe,
  button,
  enabled,
  chosen,
  onPress,
}) => (
  <View style={[styles.row, chosen && styles.chosen]}>
    <View style={styles.text}>
      <Text style={styles.name}>
        {name}　<Text style={styles.stat}>{stat}</Text>
      </Text>
      <Text style={styles.line}>{effect}</Text>
      <Text style={styles.recipe}>{recipe}</Text>
    </View>
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}を${button}`}
      disabled={!enabled}
      style={[styles.button, !enabled && styles.disabled]}
      onPress={onPress}
    >
      <Text style={styles.label}>{button}</Text>
    </Pressable>
  </View>
);

const styles = StyleSheet.create({
  row: {
    alignItems: "center",
    borderColor: "#5b5f73",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  chosen: { borderColor: "#e0b84f", backgroundColor: "#2a2618" },
  text: { flex: 1, gap: 3 },
  name: { color: "#e0b84f", fontFamily: "DotGothic16", fontSize: 17 },
  stat: { color: "#e8e8f0", fontSize: 14 },
  line: { color: "#c8cad6", fontFamily: "DotGothic16", fontSize: 13 },
  recipe: { color: "#8a8da0", fontFamily: "DotGothic16", fontSize: 12 },
  button: {
    alignItems: "center",
    backgroundColor: "#e0b84f",
    borderRadius: 6,
    minWidth: 84,
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  disabled: { backgroundColor: "#3a3c48" },
  label: { color: "#0b0b10", fontFamily: "DotGothic16", fontSize: 14 },
});
