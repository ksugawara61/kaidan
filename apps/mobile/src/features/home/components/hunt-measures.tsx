import type { FC } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";

type Props = {
  /** 「3.21 m」の形（回っている途中は入れ替えた数字） */
  height: string;
  /** 「6,412 kg」の形（回っている途中は入れ替えた数字） */
  weight: string;
  /** 金の印（「最大記録を更新！」「初討伐！」）。まだ出さないか、どちらでもなければ空 */
  badge: string;
  /** 身長と体重を出した */
  measuring: boolean;
  /** 視差効果を減らす設定。印を動かさずに出す */
  still: boolean;
};

/** 数字と印を出す長さ（ミリ秒） */
const MOTION = { fade: 260, badge: 320 } as const;

/** 討伐レポートの身長・体重と、記録を更新したときの金の印 */
export const HuntMeasures: FC<Props> = ({
  height,
  weight,
  badge,
  measuring,
  still,
}) => (
  <>
    <Animated.View
      style={[
        styles.measures,
        {
          opacity: measuring ? 1 : 0,
          transitionDuration: still ? 0 : MOTION.fade,
          transitionProperty: "opacity",
        },
      ]}
    >
      <View style={styles.row}>
        <Text style={styles.label}>身長</Text>
        <Text style={styles.value}>{height}</Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.label}>体重</Text>
        <Text style={styles.value}>{weight}</Text>
      </View>
    </Animated.View>
    <Animated.View
      style={[
        styles.badge,
        {
          opacity: badge ? 1 : 0,
          transform: [{ scale: badge || still ? 1 : 1.6 }],
          transitionDuration: still ? 0 : MOTION.badge,
          transitionProperty: ["opacity", "transform"],
        },
      ]}
    >
      <Text style={styles.badgeLabel}>{badge || " "}</Text>
    </Animated.View>
  </>
);

const styles = StyleSheet.create({
  measures: { alignSelf: "stretch", gap: 6, marginHorizontal: 24 },
  row: {
    alignItems: "baseline",
    borderBottomColor: "#3a3d4d",
    borderBottomWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingBottom: 4,
  },
  label: { color: "#9a9db0", fontFamily: "DotGothic16", fontSize: 16 },
  value: {
    color: "#ffe9a6",
    fontFamily: "DotGothic16",
    fontSize: 30,
    fontVariant: ["tabular-nums"],
  },
  badge: {
    backgroundColor: "#e0b84f",
    borderRadius: 6,
    marginTop: 4,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  badgeLabel: { color: "#0b0b10", fontFamily: "DotGothic16", fontSize: 18 },
});
