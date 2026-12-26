import type { FC } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { InventoryRow } from "./inventory-row";
import { ItemActions } from "./item-actions";
import { LabelEditor } from "./label-editor";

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
  /** 選んでいる持ち物に名前を付けられる（種類がまだ分からない） */
  nameable: boolean;
  /** 名前を入力しているところ */
  labeling: boolean;
  /** 選んでいる持ち物の種類に今付けている名前 */
  note: string;
  /** 持ち物を選ぶ。labeling なら名前の入力欄を開き、false なら閉じる */
  onSelect: (index: number, labeling?: boolean) => void;
  /**
   * 選んでいる持ち物を使う・投げる・置く、画面を閉じる、
   * 名前を付ける（label。text が付ける名前で、空なら消す）
   */
  onAction: (
    action: "use" | "throw" | "drop" | "close" | "label",
    text?: string,
  ) => void;
};

/**
 * 持ち物の画面。1 つ選ぶと、使う・投げる・置くのボタンが出る。
 * まだ分からない道具には「名前」も出て、押すと付ける名前の入力欄に替わる
 */
export const Inventory: FC<Props> = ({
  title,
  names,
  equipped,
  selected,
  verb,
  nameable,
  labeling,
  note,
  onSelect,
  onAction,
}) => (
  <View style={styles.root}>
    <View style={styles.header}>
      <Text style={styles.title}>{title}</Text>
      <Pressable accessibilityRole="button" onPress={() => onAction("close")}>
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
      {labeling && (
        <LabelEditor
          note={note}
          onSubmit={(text) => onAction("label", text)}
          onCancel={() => onSelect(selected ?? 0, false)}
        />
      )}
      {!labeling && verb !== undefined && (
        <ItemActions
          verb={verb}
          nameable={nameable}
          onAction={onAction}
          onName={() => onSelect(selected ?? 0, true)}
        />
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
});
