import type { FC } from "react";
import { StyleSheet, Text, View } from "react-native";

type Props = {
  /** かかっている状態異常の名前（眠り・混乱 など） */
  conditions: readonly string[];
  /** 直近のログ（古い順）。いちばん下が最新 */
  log: readonly string[];
};

/**
 * 盤面の上に重ねる状態異常とログ。盤面の大きさを変えないので、行が増えても盤面や操作ボタンがずれない。
 * 触れても下の盤面のスワイプを邪魔しない
 */
export const LogOverlay: FC<Props> = ({ conditions, log }) => (
  <View style={styles.root}>
    {conditions.length > 0 && (
      <Text style={styles.conditions}>{conditions.join("・")}</Text>
    )}
    {log.length > 0 && (
      <View style={styles.log}>
        {log.map((line, i) => (
          <Text
            key={`${i}:${line}`}
            style={[styles.line, i === log.length - 1 && styles.latest]}
          >
            {line}
          </Text>
        ))}
      </View>
    )}
  </View>
);

const styles = StyleSheet.create({
  root: {
    alignItems: "flex-start",
    gap: 4,
    left: 8,
    pointerEvents: "none",
    position: "absolute",
    right: 8,
    top: 6,
  },
  conditions: {
    backgroundColor: "rgba(11, 11, 16, 0.6)",
    borderRadius: 4,
    color: "#c9a0f0",
    fontSize: 13,
    fontWeight: "700",
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  log: {
    backgroundColor: "rgba(11, 11, 16, 0.6)",
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  line: { color: "#a4a7b8", fontSize: 13 },
  latest: { color: "#e8e8f0" },
});
