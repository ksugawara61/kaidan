import type { FC } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

type Props = {
  /** 欄の見出し（「装備」「持ち物 3 / 20」） */
  title: string;
  /** 右端の文字のボタン（「閉じる」「並べ替え」）。なければ出さない */
  link: string | undefined;
  onPress: () => void;
};

/** 持ち物の画面の、欄の見出しと右端の文字のボタン */
export const InventoryHeading: FC<Props> = ({ title, link, onPress }) => (
  <View style={styles.header}>
    <Text style={styles.title}>{title}</Text>
    {link && (
      <Pressable accessibilityRole="button" onPress={onPress}>
        <Text style={styles.link}>{link}</Text>
      </Pressable>
    )}
  </View>
);

const styles = StyleSheet.create({
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  title: { color: "#e8e8f0", fontFamily: "DotGothic16", fontSize: 17 },
  link: {
    color: "#7fc8f8",
    fontFamily: "DotGothic16",
    fontSize: 15,
    padding: 4,
  },
});
