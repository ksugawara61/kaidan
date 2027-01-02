import type { FC } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Icon } from "./icon";

type Props = {
  /** 空の枠は plus、矢は shot-arrow、杖は見た目の絵、技は技の種類と同じ名前の絵 */
  icon:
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
    | "crooked-staff";
  /** 右下の数字。矢は残りの本数、杖は残りの回数（種類が分からなければ ?）、技は払う量。空の枠・まだ覚えていない技・持っていない杖は空 */
  badge: string;
  /** 数字の色。arrow・staff は白、fullness は満腹度の橙、hp は体力の赤 */
  pays: "arrow" | "staff" | "fullness" | "hp" | "none";
  /** 今使える。使えないときは暗くし、押しても何もしない（長押しで入れ替えはできる） */
  usable: boolean;
  /** 空の枠（点線の縁） */
  empty: boolean;
  /** 冒険が終わった（押せなくする） */
  disabled: boolean;
  /** 編集中（押すと使わずに登録の一覧を開く）。縁を金色にし、使えない枠も押せる */
  editMode: boolean;
  accessibilityLabel: string;
  onPress: () => void;
  onLongPress: () => void;
};

/** 数字の色 */
const BADGE = {
  arrow: "#fbf8ee",
  staff: "#fbf8ee",
  fullness: "#ffc46b",
  hp: "#ff8a7a",
  none: "#fbf8ee",
} as const;

/**
 * ショートカットの 1 枠。丸いボタンの真ん中に矢・杖・技の絵、右下に残りの本数・回数か払う量を出す。
 * 押すと使い（空の枠か編集中なら登録の一覧を開く）、長押しでも入れ替えられる
 */
export const ShortcutSlot: FC<Props> = ({
  icon,
  badge,
  pays,
  usable,
  empty,
  disabled,
  editMode,
  accessibilityLabel,
  onPress,
  onLongPress,
}) => (
  <Pressable
    accessibilityLabel={accessibilityLabel}
    accessibilityRole="button"
    accessibilityState={{ disabled: disabled || (!usable && !editMode) }}
    disabled={disabled}
    style={({ pressed }) => [
      styles.root,
      empty && styles.empty,
      editMode && styles.editing,
      pressed && (usable || editMode) && styles.pressed,
    ]}
    onPress={onPress}
    onLongPress={onLongPress}
  >
    <View style={!usable && !empty && styles.unusable}>
      <Icon name={icon} rotate={0} size={32} />
    </View>
    {badge !== "" && (
      <Text style={[styles.badge, { color: BADGE[pays] }]}>{badge}</Text>
    )}
  </Pressable>
);

const styles = StyleSheet.create({
  root: {
    alignItems: "center",
    backgroundColor: "rgba(34, 38, 64, 0.72)",
    borderColor: "#8d92b8",
    borderRadius: 24,
    borderWidth: 2,
    height: 48,
    justifyContent: "center",
    outlineColor: "#000000",
    outlineStyle: "solid",
    outlineWidth: 1,
    width: 48,
  },
  empty: { backgroundColor: "rgba(20, 22, 40, 0.5)", borderStyle: "dashed" },
  editing: { borderColor: "#e0b84f" },
  pressed: { transform: [{ translateY: 2 }] },
  unusable: { opacity: 0.3 },
  badge: {
    backgroundColor: "rgba(6, 6, 14, 0.85)",
    borderRadius: 4,
    bottom: -2,
    fontFamily: "DotGothic16",
    fontSize: 12,
    minWidth: 18,
    paddingHorizontal: 3,
    position: "absolute",
    right: -2,
    textAlign: "center",
  },
});
