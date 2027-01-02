import type { FC } from "react";
import { StyleSheet, View } from "react-native";
import { ShortcutBar } from "../../components/shortcut-bar";
import { type Params as Props, useService } from "./service";
import { Picker } from "./sub-features/picker";

/**
 * 攻撃のボタンの上の 3 つのショートカット（矢・杖・技）と、枠の左の「編集」、枠に登録する一覧。
 * 枠の段は画面の幅いっぱいに取って右に寄せ、その下にパッド（children の先頭、左）と右下のボタン（持ち物・向き・攻撃・降りる・拾う。残りの children）を並べる。
 * 枠の段がパッドより上にあるので、狭い画面や「編集」で枠の段の幅が変わっても、右下のボタンを押し出さずパッドとも重ならない
 */
export const Shortcuts: FC<Props> = (props) => {
  const s = useService(props);

  return (
    <View style={styles.root}>
      <View style={styles.bar}>
        <ShortcutBar
          icons={s.icons}
          badges={s.badges}
          pays={s.pays}
          usable={s.usable}
          empty={s.empty}
          labels={s.labels}
          disabled={s.disabled}
          editMode={s.editMode}
          onPress={s.handlePress}
          onEdit={s.handleToggleEdit}
          onLongPress={s.handleLongPress}
        />
      </View>
      {s.picker && (
        <Picker
          {...s.picker}
          summary={s.summary}
          onChoose={s.handleChoose}
          onClear={s.handleClear}
          onClose={s.handleClose}
        />
      )}
      <View style={styles.bottom}>
        {s.pad}
        <View style={styles.row}>{s.buttons}</View>
      </View>
    </View>
  );
};

// どの段も、ボタンのないところは下の盤面にスワイプが届くようにする
const styles = StyleSheet.create({
  root: { gap: 8, pointerEvents: "box-none" },
  // 枠の段（右寄せ）
  bar: { alignItems: "flex-end", pointerEvents: "box-none" },
  // パッド（左下）と右下のボタン
  bottom: {
    alignItems: "flex-end",
    flexDirection: "row",
    justifyContent: "space-between",
    pointerEvents: "box-none",
  },
  // 持ち物・向き・攻撃などのボタン（右下）
  row: {
    alignItems: "flex-end",
    flexDirection: "row",
    gap: 8,
    pointerEvents: "box-none",
  },
});
