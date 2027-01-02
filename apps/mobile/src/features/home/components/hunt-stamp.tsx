import type { FC } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { BossPortrait } from "./boss-portrait";

type Props = {
  boss: "horned-beast" | "ash-dragon" | "moss-toad" | "frost-wolf";
  /** 「討伐！」の判を押した */
  stamped: boolean;
  /** 視差効果を減らす設定。判を動かさずに出す */
  still: boolean;
};

/** 判を押す長さ（ミリ秒） */
const STAMP_MS = 220;

/** 討伐レポートの、倒れたボスの大きな絵と、その上に押す「討伐！」の判 */
export const HuntStamp: FC<Props> = ({ boss, stamped, still }) => (
  <View style={styles.art}>
    <View style={styles.fallen}>
      <BossPortrait boss={boss} shadow={false} size={192} />
    </View>
    <Animated.View
      style={[
        styles.stamp,
        {
          opacity: stamped ? 1 : 0,
          transform: [
            { rotate: "-12deg" },
            { scale: stamped || still ? 1 : 2.4 },
          ],
          transitionDuration: still ? 0 : STAMP_MS,
          transitionProperty: ["opacity", "transform"],
        },
      ]}
    >
      <Text style={styles.label}>討伐！</Text>
    </Animated.View>
  </View>
);

const styles = StyleSheet.create({
  art: {
    alignItems: "center",
    height: 208,
    justifyContent: "center",
    width: 260,
  },
  // 倒れたボス。少し傾けて暗くする
  fallen: { opacity: 0.85, transform: [{ rotate: "8deg" }] },
  stamp: {
    borderColor: "#d8423a",
    borderRadius: 10,
    borderWidth: 4,
    paddingHorizontal: 18,
    paddingVertical: 4,
    position: "absolute",
  },
  label: { color: "#ff5a4a", fontFamily: "DotGothic16", fontSize: 44 },
});
