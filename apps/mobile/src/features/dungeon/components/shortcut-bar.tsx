import type { FC } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ShortcutSlot } from "./shortcut-slot";

type Props = {
  /** 枠ごとの絵（左から。shortcut-slot.tsx の icon） */
  icons: readonly (
    | "plus"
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
  /** 枠ごとの右下の数字（icons と同じ並び） */
  badges: readonly string[];
  /** 枠ごとの数字の色（icons と同じ並び） */
  pays: readonly ("arrow" | "staff" | "fullness" | "hp" | "none")[];
  /** 枠ごとに今使えるか（icons と同じ並び） */
  usable: readonly boolean[];
  /** 枠ごとに空か（icons と同じ並び） */
  empty: readonly boolean[];
  /** 枠ごとの読み上げ（icons と同じ並び） */
  labels: readonly string[];
  /** 冒険が終わった（押せなくする） */
  disabled: boolean;
  /** 編集中（枠を押すと使わずに登録の一覧を開く）。枠の縁を金色にし、「編集」を「やめる」にする */
  editMode: boolean;
  /** i 番目の枠を押した */
  onPress: (index: number) => void;
  /** 「編集」を押した（編集中を始める・終える） */
  onEdit: () => void;
  /** i 番目の枠を長押しした（入れ替える） */
  onLongPress: (index: number) => void;
};

/**
 * 攻撃のボタンの上、降りる・拾うの枠のさらに上に並べる 3 つのショートカット。
 * 左端の「編集」を押すと、枠を押して入れ替え・外すができる（長押しの効かない環境でも）
 */
export const ShortcutBar: FC<Props> = ({
  icons,
  badges,
  pays,
  usable,
  empty,
  labels,
  disabled,
  editMode,
  onPress,
  onEdit,
  onLongPress,
}) => (
  <View style={[styles.root, disabled && styles.disabled]}>
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        editMode ? "編集をやめる" : "ショートカットを編集する"
      }
      accessibilityState={{ selected: editMode }}
      disabled={disabled}
      style={[styles.edit, editMode && styles.editing]}
      onPress={onEdit}
    >
      <Text style={[styles.editText, editMode && styles.editingText]}>
        {editMode ? "やめる" : "編集"}
      </Text>
    </Pressable>
    {icons.map((icon, i) => (
      <ShortcutSlot
        // 枠は増えも並べ替えもしないので位置で区別する
        key={i}
        icon={icon}
        badge={badges[i] ?? ""}
        pays={pays[i] ?? "none"}
        usable={usable[i] ?? false}
        empty={empty[i] ?? true}
        disabled={disabled}
        editMode={editMode}
        accessibilityLabel={labels[i] ?? ""}
        onPress={() => onPress(i)}
        onLongPress={() => onLongPress(i)}
      />
    ))}
  </View>
);

const styles = StyleSheet.create({
  root: { alignItems: "center", flexDirection: "row", gap: 8 },
  disabled: { opacity: 0.4 },
  // 枠より小さい文字のボタン。「編集」と「やめる」で幅が変わらないよう幅を決めておく
  edit: {
    alignItems: "center",
    backgroundColor: "rgba(20, 22, 40, 0.72)",
    borderColor: "#8d92b8",
    borderRadius: 6,
    borderWidth: 1,
    paddingVertical: 4,
    width: 56,
  },
  editing: {
    backgroundColor: "rgba(224, 184, 79, 0.9)",
    borderColor: "#e0b84f",
  },
  editText: { color: "#e8e8f0", fontFamily: "DotGothic16", fontSize: 13 },
  editingText: { color: "#1a1a2e" },
});
