import type { FC } from "react";
import { StyleSheet, View } from "react-native";
import { GameText } from "./game-text";
import { Gauge } from "./gauge";

type Props = {
  /** 「攻 6」 */
  label: string;
  /** 武器・盾の傷みの残り（0〜1）。傷まない物は 1 */
  ratio: number;
  tone: "good" | "warn" | "danger";
  /** 元の半分まで下がりきった（数を赤くする） */
  spent: boolean;
};

/**
 * HUD の攻・防の数と、その横の武器・盾の傷みの小さなバー。持ち物を開かなくても砥石の使い時がわかる。
 * 下がりきったらバーが空になり、数も赤くなる
 */
export const WearMark: FC<Props> = ({ label, ratio, tone, spent }) => (
  <View style={styles.root}>
    <GameText size={12} color={spent ? "#ff7a6a" : "#b9b6c8"}>
      {label}
    </GameText>
    <View style={styles.bar}>
      <Gauge value={ratio} max={1} tone={tone} height={6} />
    </View>
  </View>
);

const styles = StyleSheet.create({
  root: { alignItems: "center", flexDirection: "row", gap: 3 },
  bar: { flexDirection: "row", width: 24 },
});
