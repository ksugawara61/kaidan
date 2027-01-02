import type { FC } from "react";
import { StyleSheet, View } from "react-native";
import { WearMark } from "./wear-mark";

type Props = {
  atk: number;
  def: number;
  /** 武器・盾の傷みの残り（0〜1）と色。下がりきった（spent）ら数も赤くする */
  atkWear: number;
  atkTone: "good" | "warn" | "danger";
  atkSpent: boolean;
  defWear: number;
  defTone: "good" | "warn" | "danger";
  defSpent: boolean;
};

/** HUD の攻・防。それぞれの横に武器・盾の傷みの小さなバーを出す */
export const HudStats: FC<Props> = (p) => (
  <View style={styles.root}>
    <WearMark
      label={`攻 ${p.atk}`}
      ratio={p.atkWear}
      tone={p.atkTone}
      spent={p.atkSpent}
    />
    <WearMark
      label={`防 ${p.def}`}
      ratio={p.defWear}
      tone={p.defTone}
      spent={p.defSpent}
    />
  </View>
);

const styles = StyleSheet.create({
  root: { alignItems: "center", flexDirection: "row", gap: 8 },
});
