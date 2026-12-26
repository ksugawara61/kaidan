import type { FC } from "react";
import { StyleSheet, View } from "react-native";
import { GameText } from "./game-text";
import { Gauge } from "./gauge";

type Props = {
  /** 左の見出し（HP・満腹・EXP） */
  label: string;
  value: number;
  max: number;
  tone: "good" | "warn" | "danger" | "food" | "xp";
  /** バーの高さ（px） */
  height: number;
  /** 右に出す数（20/28・40% など） */
  text: string;
  /** 右の数の大きさ（px）と色 */
  textSize: number;
  textColor: string;
};

/** ステータスの 1 行。見出し・バー・数を横に並べる。見出しと数の幅は決めておき、数が変わってもバーがずれない */
export const GaugeRow: FC<Props> = ({
  label,
  value,
  max,
  tone,
  height,
  text,
  textSize,
  textColor,
}) => (
  <View style={styles.root}>
    <View style={styles.label}>
      <GameText size={12} color="#b9b6c8">
        {label}
      </GameText>
    </View>
    <Gauge value={value} max={max} tone={tone} height={height} />
    <View style={styles.value}>
      <GameText size={textSize} color={textColor}>
        {text}
      </GameText>
    </View>
  </View>
);

const styles = StyleSheet.create({
  root: { alignItems: "center", flexDirection: "row", gap: 6, minHeight: 18 },
  label: { width: 30 },
  value: { alignItems: "flex-end", width: 64 },
});
