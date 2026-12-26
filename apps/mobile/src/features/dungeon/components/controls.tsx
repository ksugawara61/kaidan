import type { FC } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

type Props = {
  onStairs: boolean;
  /** 冒険が終わった（結果の画面を重ねるので、ボタンは出さない） */
  over: boolean;
  onDescend: () => void;
  /** 持ち物の画面を開く */
  onInventory: () => void;
};

/** 持ち物のボタンと、階段の上なら「降りる」を出す。移動・攻撃・待機は 8 方向パッド（移動はスワイプでも） */
export const Controls: FC<Props> = ({
  onStairs,
  over,
  onDescend,
  onInventory,
}) => (
  <View style={styles.root}>
    {!over && (
      <View style={styles.row}>
        <Pressable style={styles.secondary} onPress={() => onInventory()}>
          <Text style={styles.secondaryLabel}>持ち物</Text>
        </Pressable>
        {onStairs ? (
          <Pressable style={styles.button} onPress={onDescend}>
            <Text style={styles.label}>階段を降りる</Text>
          </Pressable>
        ) : (
          <Text style={styles.hint}>タップで移動、長押しで向き・罠探し</Text>
        )}
      </View>
    )}
  </View>
);

const styles = StyleSheet.create({
  root: { alignItems: "center", minHeight: 48, justifyContent: "center" },
  button: {
    backgroundColor: "#e0b84f",
    borderRadius: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  label: { color: "#0b0b10", fontSize: 16, fontWeight: "700" },
  row: { alignItems: "center", flexDirection: "row", gap: 12 },
  secondary: {
    borderColor: "#5b5f73",
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  secondaryLabel: { color: "#e8e8f0", fontSize: 15, fontWeight: "600" },
  hint: { color: "#5b5f73", fontSize: 13 },
});
