import type { FC } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Icon } from "./icon";

type Props = {
  /** 「ショートカット 2 に登録する」 */
  title: string;
  /** 一覧の行の絵（持っている矢、持っている杖、覚えた技の順） */
  icons: readonly (
    | "shot-arrow"
    | "fireball"
    | "gust"
    | "lull"
    | "thunder"
    | "pray"
    | "smash"
    | "sweep"
    | "roar"
    | "violet-staff"
    | "crooked-staff"
  )[];
  /** 行の名前（icons と同じ並び） */
  names: readonly string[];
  /** 行の補足。矢は残りの本数、杖は残りの回数、技は払う量と説明（icons と同じ並び） */
  notes: readonly string[];
  /** 今の枠に入っているもの（icons と同じ並び。印を付ける） */
  current: readonly boolean[];
  /** 一覧に何もないときの案内（並ぶ物があれば空） */
  hint: string;
  /** 枠に入っている物（「今：木の矢を撃つ（残り 7 本）」）。入っていれば一覧の上に「枠から外す」を出し、その下に添える */
  clearNote: string | undefined;
  /** 枠の入れ替え・外し方の案内（タイトルの下に出す） */
  tip: string;
  /** i 番目の行を枠に入れる */
  onChoose: (index: number) => void;
  /** 枠を空にする */
  onClear: () => void;
  onClose: () => void;
};

/**
 * ショートカットの登録の一覧。持っている矢・杖と覚えた技を並べ、押した物をその枠に入れる。
 * 払う量の足りない技や払っていない矢・杖も登録はできる（枠で暗く出る）
 */
export const ShortcutPicker: FC<Props> = ({
  title,
  icons,
  names,
  notes,
  current,
  hint,
  clearNote,
  tip,
  onChoose,
  onClear,
  onClose,
}) => (
  <Modal transparent animationType="none" onRequestClose={onClose}>
    <View style={styles.root}>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        <Pressable accessibilityRole="button" onPress={onClose}>
          <Text style={styles.close}>閉じる</Text>
        </Pressable>
      </View>
      <Text style={styles.tip}>{tip}</Text>
      {clearNote !== undefined && (
        <Pressable
          accessibilityRole="button"
          style={styles.clear}
          onPress={onClear}
        >
          <Text style={styles.clearText}>枠から外す</Text>
          <Text style={styles.note}>{clearNote}</Text>
        </Pressable>
      )}
      <ScrollView style={styles.list}>
        {hint !== "" && <Text style={styles.hint}>{hint}</Text>}
        {icons.map((icon, i) => (
          <Pressable
            key={names[i]}
            accessibilityRole="button"
            style={[styles.row, current[i] && styles.current]}
            onPress={() => onChoose(i)}
          >
            <Icon name={icon} rotate={0} size={32} />
            <View style={styles.text}>
              <Text style={styles.name}>{names[i]}</Text>
              <Text style={styles.note}>{notes[i]}</Text>
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  </Modal>
);

const styles = StyleSheet.create({
  // 持ち物の画面（inventory.tsx）と同じ枠。画面いっぱいに開く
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
  close: {
    color: "#7fc8f8",
    fontFamily: "DotGothic16",
    fontSize: 15,
    padding: 4,
  },
  list: { flex: 1 },
  row: {
    alignItems: "center",
    borderBottomColor: "rgba(233, 226, 200, 0.2)",
    borderBottomWidth: 1,
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 8,
    paddingVertical: 10,
  },
  current: { backgroundColor: "rgba(224, 184, 79, 0.18)" },
  text: { flex: 1, gap: 4 },
  name: { color: "#e0b84f", fontFamily: "DotGothic16", fontSize: 16 },
  note: { color: "#c8cad6", fontFamily: "DotGothic16", fontSize: 13 },
  hint: {
    color: "#c8cad6",
    fontFamily: "DotGothic16",
    fontSize: 14,
    paddingHorizontal: 8,
    paddingVertical: 12,
  },
  tip: {
    color: "#c8cad6",
    fontFamily: "DotGothic16",
    fontSize: 13,
    marginBottom: 8,
  },
  // 枠から外すボタン。一覧の上に、赤い縁で目立たせる
  clear: {
    alignItems: "center",
    backgroundColor: "rgba(255, 138, 122, 0.12)",
    borderColor: "#ff8a7a",
    borderRadius: 6,
    borderWidth: 2,
    gap: 4,
    marginBottom: 8,
    paddingVertical: 10,
  },
  clearText: { color: "#ff8a7a", fontFamily: "DotGothic16", fontSize: 16 },
});
