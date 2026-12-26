import type { FC } from "react";
import { StyleSheet, Text, View } from "react-native";

type Props = {
  depth: number;
  goalDepth: number;
  hp: number;
  maxHp: number;
  level: number;
  /** 今のレベルになってからためた経験値 */
  xp: number;
  /** 次のレベルに上がるのに要る経験値 */
  nextXp: number;
  atk: number;
  def: number;
  fullness: number;
  maxFullness: number;
  /** 持っているお金（ゴールド） */
  gold: number;
  /** かかっている状態異常の名前（眠り・混乱 など） */
  conditions: readonly string[];
  log: readonly string[];
};

/** 階・体力・満腹度、レベルと経験値（バー付き）・攻撃力・防御力、状態異常と、直近のログを出す */
export const Hud: FC<Props> = ({
  depth,
  goalDepth,
  hp,
  maxHp,
  level,
  xp,
  nextXp,
  atk,
  def,
  fullness,
  maxFullness,
  gold,
  conditions,
  log,
}) => (
  <View style={styles.root}>
    <View style={styles.row}>
      <Text style={styles.stat}>
        地下 {depth} / {goalDepth} 階
      </Text>
      <Text style={styles.stat}>
        HP {hp} / {maxHp}
      </Text>
      <Text style={[styles.stat, fullness === 0 && styles.starving]}>
        満腹 {Math.round((fullness / maxFullness) * 100)}%
      </Text>
    </View>
    <View style={styles.row}>
      <Text style={styles.stat}>Lv {level}</Text>
      <Text style={styles.sub}>
        経験値 {xp} / {nextXp}
      </Text>
      <Text style={styles.sub}>
        攻撃 {atk}　防御 {def}
      </Text>
      <Text style={styles.sub}>{gold} G</Text>
    </View>
    <View style={styles.xpBar}>
      <View style={[styles.xpFill, { flex: xp }]} />
      <View style={{ flex: nextXp - xp }} />
    </View>
    {conditions.length > 0 && (
      <Text style={styles.conditions}>{conditions.join("・")}</Text>
    )}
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
    alignItems: "baseline",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  stat: { color: "#e8e8f0", fontSize: 16, fontWeight: "600" },
  sub: { color: "#c8cad8", fontSize: 14 },
  starving: { color: "#f07a6a" },
  xpBar: {
    backgroundColor: "#262833",
    borderRadius: 2,
    flexDirection: "row",
    height: 4,
    marginBottom: 6,
    overflow: "hidden",
  },
  xpFill: { backgroundColor: "#7fc8f8" },
  conditions: {
    color: "#c9a0f0",
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 2,
  },
  log: { color: "#8a8da0", fontSize: 13 },
  latest: { color: "#e8e8f0" },
});
