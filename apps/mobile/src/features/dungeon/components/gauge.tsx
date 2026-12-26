import type { FC } from "react";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

type Props = {
  value: number;
  max: number;
  /** 色。体力は残りに応じて good・warn・danger、満腹度は food、経験値は xp */
  tone: "good" | "warn" | "danger" | "food" | "xp";
  /** 高さ（px） */
  height: number;
};

/** 中の色（明るい上側・本体・暗い下側）。上下に段を付けてドット絵のグラデーションにする */
const COLORS = {
  good: ["#b6f58a", "#58c24a", "#2f7d2e"],
  warn: ["#ffe58a", "#e7b53a", "#9a6c16"],
  danger: ["#ff9ac0", "#d22a6a", "#7a1040"],
  food: ["#ffd39a", "#e08a3a", "#8f4d18"],
  xp: ["#b4e6ff", "#4fa8e8", "#24609a"],
} as const;

/** 減った分の残り（赤）は少し待ってから縮む */
const TRAIL_MOTION = {
  transitionDelay: 250,
  transitionDuration: 450,
  transitionProperty: "width",
  transitionTimingFunction: "ease-in",
} as const;

/** 本体はすぐに追いつく */
const BAR_MOTION = {
  transitionDuration: 120,
  transitionProperty: "width",
} as const;

/**
 * 光沢のあるバー。値が減ると、減った分が赤く残ってから遅れて縮む（どれだけ削られたか見える）。
 * 動きは Reanimated の CSS トランジションで、React を再描画せずに動かす
 */
export const Gauge: FC<Props> = ({ value, max, tone, height }) => (
  <View style={[styles.track, { height }]}>
    <Animated.View
      style={[
        styles.fill,
        styles.trail,
        TRAIL_MOTION,
        { width: `${Math.min(100, (value / Math.max(1, max)) * 100)}%` },
      ]}
    />
    <Animated.View
      style={[
        styles.fill,
        BAR_MOTION,
        {
          backgroundColor: COLORS[tone][1],
          width: `${Math.min(100, (value / Math.max(1, max)) * 100)}%`,
        },
      ]}
    >
      <View style={[styles.band, { backgroundColor: COLORS[tone][0] }]} />
      <View style={styles.body} />
      <View style={[styles.band, { backgroundColor: COLORS[tone][2] }]} />
    </Animated.View>
    <View style={styles.gloss} />
  </View>
);

const styles = StyleSheet.create({
  track: {
    backgroundColor: "#14121e",
    borderColor: "#000000",
    borderRadius: 2,
    borderWidth: 1,
    flex: 1,
    overflow: "hidden",
  },
  fill: { bottom: 0, left: 0, position: "absolute", top: 0 },
  trail: { backgroundColor: "#e8433a" },
  band: { height: "25%" },
  body: { flex: 1 },
  gloss: {
    backgroundColor: "rgba(255, 255, 255, 0.22)",
    height: "35%",
    left: 1,
    position: "absolute",
    right: 1,
    top: 1,
  },
});
