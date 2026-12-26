import type { FC } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { InventoryRow } from "./inventory-row";

type Props = {
  /** 「持ち物 3 / 20」 */
  title: string;
  /** 持ち物の名前。並びは拾った順 */
  names: readonly string[];
  /** 装備している武器・盾か（names と同じ並び） */
  equipped: readonly boolean[];
  /** 選んでいる持ち物の位置。選んでいなければ undefined */
  selected: number | undefined;
  /** 選んでいる持ち物を使うときの動詞（食べる・飲む・装備する・外す など） */
  verb: string | undefined;
  onSelect: (index: number) => void;
  /** 選んでいる持ち物を使う・投げる・置く */
  onAction: (action: "use" | "throw" | "drop") => void;
  onClose: () => void;
};

/** 持ち物の画面。1 つ選ぶと、使う・投げる・置くのボタンが出る */
export const Inventory: FC<Props> = ({
  title,
  names,
  equipped,
  selected,
  verb,
  onSelect,
  onAction,
  onClose,
}) => (
  <View style={styles.root}>
    <View style={styles.header}>
      <Text style={styles.title}>{title}</Text>
      <Pressable accessibilityRole="button" onPress={onClose}>
        <Text style={styles.close}>閉じる</Text>
      </Pressable>
    </View>
    <ScrollView style={styles.list}>
      {names.length === 0 && <Text style={styles.empty}>何も持っていない</Text>}
      {names.map((name, i) => (
        <InventoryRow
          key={`${i}:${name}`}
          name={name}
          equipped={equipped[i] ?? false}
          selected={i === selected}
          onPress={() => onSelect(i)}
        />
      ))}
    </ScrollView>
    <View style={styles.actions}>
      {verb !== undefined && (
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
        </View>
      )}
    </View>
  </View>
);

const styles = StyleSheet.create({
  root: {
    backgroundColor: "rgba(11, 11, 16, 0.94)",
    bottom: 0,
    left: 0,
    padding: 12,
    position: "absolute",
    right: 0,
    top: 0,
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  title: { color: "#e8e8f0", fontSize: 17, fontWeight: "700" },
  close: { color: "#7fc8f8", fontSize: 15, padding: 4 },
  list: { flex: 1 },
  empty: { color: "#8a8da0", fontSize: 14, padding: 8 },
  actions: { justifyContent: "center", minHeight: 56 },
  buttons: { flexDirection: "row", gap: 8, justifyContent: "center" },
  button: {
    backgroundColor: "#e0b84f",
    borderRadius: 8,
    minWidth: 96,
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
