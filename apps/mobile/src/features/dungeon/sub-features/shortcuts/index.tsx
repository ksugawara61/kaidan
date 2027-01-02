import type { FC } from "react";
import { StyleSheet, View } from "react-native";
import { ShortcutBar } from "../../components/shortcut-bar";
import { type Params as Props, useService } from "./service";
import { Picker } from "./sub-features/picker";

/**
 * 攻撃のボタンの上の 3 つのショートカット（矢・杖・技）と、枠の左の「編集」、枠に登録する一覧。
 * 右下のボタン（持ち物・向き・攻撃・降りる・拾う。children）をその下に置き、階段・足元の道具で出るボタンと重ならないようにする
 */
export const Shortcuts: FC<Props> = (props) => {
  const s = useService(props);

  return (
    <View style={styles.root}>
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
      {s.picker && (
        <Picker
          {...s.picker}
          summary={s.summary}
          onChoose={s.handleChoose}
          onClear={s.handleClear}
          onClose={s.handleClose}
        />
      )}
      <View style={styles.row}>{s.children}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { alignItems: "flex-end", gap: 8 },
  // 持ち物・向き・攻撃などのボタン（右下）
  row: { alignItems: "flex-end", flexDirection: "row", gap: 8 },
});
