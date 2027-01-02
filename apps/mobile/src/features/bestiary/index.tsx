import type { FC } from "react";
import { StyleSheet, View } from "react-native";
import { BestiaryList } from "./components/bestiary-list";
import { BestiaryRow } from "./components/bestiary-row";
import { Header } from "./components/header";
import { type Params as Props, useService } from "./service";

/** 討伐図鑑の画面。ボスごとに姿・倒した回数・最大と最小の大きさを並べ、まだ倒していないボスは影だけを出す */
export const Bestiary: FC<Props> = (props) => {
  const s = useService(props);

  if ("loading" in s) return <View style={styles.root} />;

  return (
    <View style={styles.root}>
      <Header total={s.total} onBack={s.handleBack} />
      <BestiaryList>
        {s.bosses.map((boss, i) => (
          <BestiaryRow
            key={boss}
            boss={boss}
            known={s.known[i] ?? false}
            name={s.names[i] ?? ""}
            place={s.places[i] ?? ""}
            kills={s.kills[i] ?? ""}
            largest={s.largest[i] ?? ""}
            smallest={s.smallest[i] ?? ""}
          />
        ))}
      </BestiaryList>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    alignItems: "center",
    flex: 1,
    gap: 12,
    justifyContent: "center",
    paddingVertical: 24,
  },
});
