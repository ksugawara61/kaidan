import type { FC } from "react";
import { StyleSheet, Text, View } from "react-native";

type Props = {
  depth: number;
  turn: number;
  hp: number;
  maxHp: number;
  log: readonly string[];
};

/** 階・ターン・体力と、直近のログを出す */
export const Hud: FC<Props> = ({ depth, turn, hp, maxHp, log }) => (
  <View style={styles.root}>
    <View style={styles.row}>
      <Text style={styles.stat}>地下 {depth} 階</Text>
      <Text style={styles.stat}>
        HP {hp} / {maxHp}
      </Text>
      <Text style={styles.stat}>ターン {turn}</Text>
    </View>
    {log.map((line, i) => (
      <Text
        key={`${i}:${line}`}
        style={[styles.log, i === log.length - 1 && styles.latest]}
      >
        {line}
      </Text>
    ))}
  </View>
);

const styles = StyleSheet.create({
  root: { gap: 2, paddingHorizontal: 12, paddingVertical: 8 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  stat: { color: "#e8e8f0", fontSize: 16, fontWeight: "600" },
  log: { color: "#8a8da0", fontSize: 13 },
  latest: { color: "#e8e8f0" },
});
