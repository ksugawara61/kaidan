import type { FC } from "react";
import { StyleSheet, Text, View } from "react-native";
import type { HudView } from "../transform";

/** 左上に体力（赤い丸）、右上に点 */
export const Hud: FC<HudView> = ({ hearts, score }) => (
  <View style={styles.root}>
    <View style={styles.hearts}>
      {hearts.map((full, i) => (
        <View
          key={i}
          style={[styles.heart, full ? styles.full : styles.empty]}
        />
      ))}
    </View>
    <Text style={styles.score}>{`両 ${score}`}</Text>
  </View>
);

const styles = StyleSheet.create({
  root: {
    flexDirection: "row",
    justifyContent: "space-between",
    left: 12,
    pointerEvents: "none",
    position: "absolute",
    right: 12,
    top: 8,
  },
  hearts: { flexDirection: "row", gap: 6 },
  heart: {
    borderColor: "#120c16",
    borderRadius: 7,
    borderWidth: 2,
    height: 14,
    width: 14,
  },
  full: { backgroundColor: "#e0423a" },
  empty: { backgroundColor: "#3a2a3a" },
  score: {
    color: "#fff2c8",
    fontFamily: "DotGothic16",
    fontSize: 18,
    textShadowColor: "#120c16",
    textShadowOffset: { height: 2, width: 2 },
    textShadowRadius: 0,
  },
});
