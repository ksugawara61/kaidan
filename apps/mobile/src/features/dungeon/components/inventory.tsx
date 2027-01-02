import type { FC, ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { InventoryRow } from "./inventory-row";
import { ItemActions } from "./item-actions";
import { LabelEditor } from "./label-editor";

type Props = {
  /** 上の装備の欄（武器・盾の GearSlot）。持ち物の一覧とは別の枠 */
  children?: ReactNode;
  /** 「持ち物 3 / 20」（装備は数えない） */
  title: string;
  /** 選んだ物の 3 つ目のボタン（置く・交換・拾う） */
  place: "drop" | "swap" | "pickup";
  /** 行の名前。足元の道具（あれば先頭）と、拾った順の持ち物 */
  names: readonly string[];
  /** 選んでいる行の位置。選んでいなければ undefined */
  selected: number | undefined;
  /** 選んでいる持ち物を使うときの動詞（食べる・飲む・読む など） */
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
   * 選んでいる物を使う・投げる・置く・足元と交換する・足元から拾う、画面を閉じる、
   * 名前を付ける（label。text が付ける名前で、空なら消す）
   */
  onAction: (
    action: "use" | "throw" | "drop" | "swap" | "pickup" | "close" | "label",
    text?: string,
  ) => void;
};

/**
 * 持ち物の画面。上に装備の欄（武器・盾。選べず、外す・置く・投げることはできない）、その下に道具の一覧を出す。1 つ選ぶと、使う・投げる・置くのボタンが出る。足元に道具があれば一覧の先頭の行に出し、
 * 選ぶと拾わずに使う・投げる・拾うができる。足元に道具があるときの持ち物は「置く」の代わりに「交換」。
 * まだ分からない道具には「名前」も出て、押すと付ける名前の入力欄に替わる
 */
export const Inventory: FC<Props> = ({
  children,
  title,
  place,
  names,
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
      <Text style={styles.title}>装備</Text>
      <Pressable accessibilityRole="button" onPress={() => onAction("close")}>
        <Text style={styles.close}>閉じる</Text>
      </Pressable>
    </View>
    <View style={styles.gear}>{children}</View>
    <Text style={[styles.title, styles.section]}>{title}</Text>
    <ScrollView style={styles.list}>
      {names.length === 0 && <Text style={styles.empty}>何も持っていない</Text>}
      {names.map((name, i) => (
        <InventoryRow
          key={`${i}:${name}`}
          name={name}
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
          place={place}
          onAction={onAction}
          onName={() => onSelect(selected ?? 0, true)}
        />
      )}
    </View>
  </View>
);

const styles = StyleSheet.create({
  // RPG のウィンドウ風の枠（components/frame.tsx と同じ色）。画面いっぱいに開く
  root: {
    backgroundColor: "rgba(20, 24, 58, 0.97)",
    borderColor: "#e9e2c8",
    borderRadius: 6,
    borderWidth: 2,
    bottom: 8,
    left: 8,
    outlineColor: "#000000",
    outlineStyle: "solid",
    outlineWidth: 2,
    padding: 12,
    position: "absolute",
    right: 8,
    top: 8,
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  title: { color: "#e8e8f0", fontFamily: "DotGothic16", fontSize: 17 },
  // 装備の欄は持ち物の一覧と線で分ける
  gear: {
    borderBottomColor: "rgba(233, 226, 200, 0.35)",
    borderBottomWidth: 1,
    marginBottom: 8,
    paddingBottom: 6,
  },
  section: { marginBottom: 4 },
  close: {
    color: "#7fc8f8",
    fontFamily: "DotGothic16",
    fontSize: 15,
    padding: 4,
  },
  list: { flex: 1 },
  empty: {
    color: "#8a8da0",
    fontFamily: "DotGothic16",
    fontSize: 14,
    padding: 8,
  },
  actions: { justifyContent: "center", minHeight: 56 },
});
