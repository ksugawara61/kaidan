import type { FC } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

type Props = {
  /** 使うときの動詞（食べる・飲む・装備する・外す など） */
  verb: string;
  /** 名前を付けられる（種類がまだ分からない） */
  nameable: boolean;
  onAction: (action: "use" | "throw" | "drop") => void;
  /** 「名前」を押した */
  onName: () => void;
};

/** 選んだ持ち物のボタン。使う・投げる・置くと、分からない道具には「名前」 */
export const ItemActions: FC<Props> = ({
  verb,
  nameable,
  onAction,
  onName,
}) => (
  <View style={styles.buttons}>
    <Pressable style={styles.button} onPress={() => onAction("use")}>
      <Text style={styles.label}>{verb}</Text>
    </Pressable>
    <Pressable style={styles.button} onPress={() => onAction("throw")}>
      <Text style={styles.label}>投げる</Text>
    </Pressable>
    <Pressable style={styles.button} onPress={() => onAction("drop")}>
      <Text style={styles.label}>置く</Text>
    </Pressable>
    {nameable && (
      <Pressable style={styles.button} onPress={onName}>
        <Text style={styles.label}>名前</Text>
      </Pressable>
    )}
  </View>
);

const styles = StyleSheet.create({
  buttons: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    justifyContent: "center",
  },
  button: {
    backgroundColor: "#e0b84f",
    borderRadius: 8,
    minWidth: 72,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  label: {
    color: "#0b0b10",
    fontSize: 16,
    fontWeight: "700",
    textAlign: "center",
  },
});
