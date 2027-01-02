import type { FC } from "react";
import { StyleSheet, View } from "react-native";
import { GameText } from "./game-text";
import { Gauge } from "./gauge";

type Props = {
  /** 武器・盾 */
  label: string;
  /** 元の名前（岩角の剣） */
  name: string;
  /** 「攻 3 / 4」（今の強さ / 元の強さ） */
  power: string;
  /** 傷みのバーの残り（0〜1）。傷まない物は 1 */
  ratio: number;
  tone: "good" | "warn" | "danger";
  /** 「あと 10 / 30 回」「下がりきった」「傷まない」 */
  note: string;
  /** 元の半分まで下がりきった（強さと残りの字を赤くする） */
  spent: boolean;
};

const WHITE = "#e8e8f0";
const DIM = "#b9b6c8";
const RED = "#ff7a6a";

/**
 * 持ち物の画面の上の、装備の欄の 1 行。枠の名前・装備の名前・今の強さと元の強さを並べ、
 * その下に傷みのバーと残りを出す。下がりきったら色だけでなく「下がりきった」の字でもわかる
 */
export const GearSlot: FC<Props> = ({
  label,
  name,
  power,
  ratio,
  tone,
  note,
  spent,
}) => (
  <View
    accessible
    accessibilityLabel={`${label}：${name}、${power}、${note}`}
    style={styles.root}
  >
    <View style={styles.head}>
      <View style={styles.label}>
        <GameText size={12} color={DIM}>
          {label}
        </GameText>
      </View>
      <View style={styles.name}>
        <GameText size={16} color={WHITE}>
          {name}
        </GameText>
      </View>
      <GameText size={16} color={spent ? RED : WHITE}>
        {power}
      </GameText>
    </View>
    <View style={styles.wear}>
      <View style={styles.label} />
      <Gauge value={ratio} max={1} tone={tone} height={6} />
      <View style={styles.note}>
        <GameText size={12} color={spent ? RED : DIM}>
          {note}
        </GameText>
      </View>
    </View>
  </View>
);

const styles = StyleSheet.create({
  root: { gap: 4, paddingHorizontal: 8, paddingVertical: 4 },
  head: { alignItems: "center", flexDirection: "row", gap: 6 },
  label: { width: 30 },
  name: { flex: 1 },
  wear: { alignItems: "center", flexDirection: "row", gap: 6 },
  note: { alignItems: "flex-end", width: 104 },
});
