import type { FC } from "react";
import { StyleSheet, Text, View } from "react-native";
import { BossPortrait } from "./boss-portrait";

type Props = {
  boss: "horned-beast" | "ash-dragon" | "moss-toad" | "frost-wolf";
  /** 倒したことがある（ないボスは影だけ） */
  known: boolean;
  /** ボスの名前（倒していなければ「？？？」） */
  name: string;
  /** いるダンジョン（「岩角の洞の主」） */
  place: string;
  /** 「討伐 3 回」 */
  kills: string;
  /** 「最大 3.21 m・612 kg」（倒していなければ空） */
  largest: string;
  /** 「最小 2.70 m・430 kg」（倒していなければ空） */
  smallest: string;
};

/** 討伐図鑑の 1 体。左にボスの姿（倒していなければ影）、右に名前・回数・最大・最小 */
export const BestiaryRow: FC<Props> = ({
  boss,
  known,
  name,
  place,
  kills,
  largest,
  smallest,
}) => (
  <View style={[styles.root, !known && styles.unknown]}>
    <View style={styles.art}>
      <BossPortrait boss={boss} shadow={!known} size={96} />
    </View>
    <View style={styles.text}>
      <Text style={styles.place}>{place}</Text>
      <Text style={styles.name}>{name}</Text>
      <Text style={styles.kills}>{kills}</Text>
      {known && <Text style={styles.best}>{largest}</Text>}
      {known && <Text style={styles.size}>{smallest}</Text>}
    </View>
  </View>
);

const styles = StyleSheet.create({
  root: {
    alignItems: "center",
    backgroundColor: "#15161d",
    borderColor: "#3a3c48",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    padding: 8,
  },
  unknown: { backgroundColor: "#101117", borderStyle: "dashed" },
  art: {
    alignItems: "center",
    height: 96,
    justifyContent: "center",
    width: 96,
  },
  text: { flex: 1, gap: 2 },
  place: { color: "#8a8da0", fontFamily: "DotGothic16", fontSize: 11 },
  name: { color: "#e8e8f0", fontFamily: "DotGothic16", fontSize: 18 },
  kills: { color: "#e0b84f", fontFamily: "DotGothic16", fontSize: 14 },
  best: { color: "#ffe9a6", fontFamily: "DotGothic16", fontSize: 13 },
  size: { color: "#c9cbd8", fontFamily: "DotGothic16", fontSize: 13 },
});
