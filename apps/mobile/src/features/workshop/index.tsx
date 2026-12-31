import type { FC } from "react";
import { StyleSheet, View } from "react-native";
import { GearRow } from "./components/gear-row";
import { Header } from "./components/header";
import { type Params as Props, useService } from "./service";

/** 工房の画面。持ち帰った素材で武器と盾を作り、次の冒険に持ち込む装備を選ぶ */
export const Workshop: FC<Props> = (props) => {
  const s = useService(props);

  if ("loading" in s) return <View style={styles.root} />;

  return (
    <View style={styles.root}>
      <Header materials={s.materials} onBack={s.handleBack} />
      <View style={styles.list}>
        {s.names.map((name, i) => (
          <GearRow
            key={name}
            name={name}
            stat={s.stats[i] ?? ""}
            effect={s.effects[i] ?? ""}
            recipe={s.recipes[i] ?? ""}
            button={s.buttons[i] ?? ""}
            enabled={s.enabled[i] ?? false}
            chosen={s.chosen[i] ?? false}
            onPress={() => s.handlePress(i)}
          />
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { alignItems: "center", flex: 1, gap: 12, justifyContent: "center" },
  list: { alignItems: "stretch", gap: 8, maxWidth: 360, width: "92%" },
});
