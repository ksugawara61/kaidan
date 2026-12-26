import type { FC } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

type Props = {
  /** 使うときの動詞（食べる・飲む・装備する・外す など）。空なら使えない（足元の武器・盾） */
  verb: string;
  /** 名前を付けられる（種類がまだ分からない） */
  nameable: boolean;
  /** 3 つ目のボタン。置く・足元と交換する・足元から拾う */
  place: "drop" | "swap" | "pickup";
  onAction: (action: "use" | "throw" | "drop" | "swap" | "pickup") => void;
  /** 「名前」を押した */
  onName: () => void;
};

/** 3 つ目のボタンの文字 */
const PLACE_LABELS = { drop: "置く", swap: "交換", pickup: "拾う" } as const;

/** 選んだ物のボタン。使う・投げる・置く（交換・拾う）と、分からない道具には「名前」 */
export const ItemActions: FC<Props> = ({
  verb,
  nameable,
  place,
  onAction,
  onName,
}) => (
  <View style={styles.buttons}>
    {verb !== "" && (
      <Pressable style={styles.button} onPress={() => onAction("use")}>
        <Text style={styles.label}>{verb}</Text>
      </Pressable>
    )}
    <Pressable style={styles.button} onPress={() => onAction("throw")}>
      <Text style={styles.label}>投げる</Text>
    </Pressable>
    <Pressable style={styles.button} onPress={() => onAction(place)}>
      <Text style={styles.label}>{PLACE_LABELS[place]}</Text>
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
    backgroundColor: "#d6a434",
    borderBottomColor: "#603e08",
    borderBottomWidth: 4,
    borderColor: "#000000",
    borderRadius: 8,
    borderWidth: 2,
    minWidth: 72,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  label: {
    color: "#0b0b10",
    fontFamily: "DotGothic16",
    fontSize: 16,
    textAlign: "center",
  },
});
