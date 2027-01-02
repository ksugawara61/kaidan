import type { FC } from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { HuntMeasures } from "./hunt-measures";
import { HuntStamp } from "./hunt-stamp";

type Props = {
  boss: "horned-beast" | "ash-dragon" | "moss-toad" | "frost-wolf";
  /** ボスの名前 */
  name: string;
  /** 「3.21 m」の形（回っている途中は入れ替えた数字） */
  height: string;
  /** 「6,412 kg」の形（回っている途中は入れ替えた数字） */
  weight: string;
  /** 金の印（「最大記録を更新！」「初討伐！」）。まだ出さないか、どちらでもなければ空 */
  badge: string;
  /** 何回目の討伐と前の最大 */
  lines: readonly string[];
  /** 「討伐！」の判を押した */
  stamped: boolean;
  /** 身長と体重を出した */
  measuring: boolean;
  /** 最後の形まで出した（次に触れると閉じる） */
  done: boolean;
  /** 視差効果を減らす設定。判や印を動かさずに出す */
  still: boolean;
  /** 画面に触れた（途中なら最後まで飛ばし、最後なら閉じる） */
  onPress: () => void;
};

/**
 * ボスを倒したときの討伐レポート。倒れたボスの大きな絵に「討伐！」の判が押され、身長と体重が並び、
 * 記録を更新していれば金の印が出る。画面全体を覆い、触れると先へ進む（下の結果のボタンには指が届かない）
 */
export const HuntReport: FC<Props> = ({
  boss,
  name,
  lines,
  stamped,
  done,
  still,
  onPress,
  ...measures
}) => (
  <Pressable
    accessibilityLabel={done ? "結果へ進む" : "最後まで飛ばす"}
    accessibilityRole="button"
    style={styles.cover}
    onPress={onPress}
  >
    <Text style={styles.heading}>討伐レポート</Text>
    <HuntStamp boss={boss} stamped={stamped} still={still} />
    <Text style={styles.name}>{name}</Text>
    <HuntMeasures {...measures} still={still} />
    {lines.map((line) => (
      <Text key={line} style={styles.line}>
        {line}
      </Text>
    ))}
    <Text style={styles.hint}>
      {done ? "触れると結果へ" : "触れると飛ばす"}
    </Text>
  </Pressable>
);

/** 画面全体を覆う */
const FILL = {
  bottom: 0,
  left: 0,
  position: "absolute",
  right: 0,
  top: 0,
} as const;

const styles = StyleSheet.create({
  cover: {
    ...FILL,
    alignItems: "center",
    backgroundColor: "#0b0b10f2",
    gap: 10,
    justifyContent: "center",
    padding: 24,
  },
  heading: {
    color: "#9a9db0",
    fontFamily: "DotGothic16",
    fontSize: 14,
    letterSpacing: 4,
  },
  name: { color: "#e8e8f0", fontFamily: "DotGothic16", fontSize: 22 },
  line: { color: "#c9cbd8", fontFamily: "DotGothic16", fontSize: 15 },
  hint: {
    color: "#6f7388",
    fontFamily: "DotGothic16",
    fontSize: 13,
    marginTop: 12,
  },
});
