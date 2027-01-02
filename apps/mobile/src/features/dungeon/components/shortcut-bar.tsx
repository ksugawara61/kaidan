import type { FC } from "react";
import { StyleSheet, View } from "react-native";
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
  /** i 番目の枠を押した */
  onPress: (index: number) => void;
  /** i 番目の枠を長押しした（入れ替える） */
  onLongPress: (index: number) => void;
};

/** 攻撃のボタンの上、降りる・拾うの枠のさらに上に並べる 3 つのショートカット */
export const ShortcutBar: FC<Props> = ({
  icons,
  badges,
  pays,
  usable,
  empty,
  labels,
  disabled,
  onPress,
  onLongPress,
}) => (
  <View style={[styles.root, disabled && styles.disabled]}>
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
        accessibilityLabel={labels[i] ?? ""}
        onPress={() => onPress(i)}
        onLongPress={() => onLongPress(i)}
      />
    ))}
  </View>
);

const styles = StyleSheet.create({
  root: { flexDirection: "row", gap: 8 },
  disabled: { opacity: 0.4 },
});
