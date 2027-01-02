import type { FC, ReactNode } from "react";
import { ScrollView, StyleSheet } from "react-native";

type Props = {
  /** 装備の行（GearRow）の並び */
  children: ReactNode;
};

/** 装備の並び。短いときは中身の高さに縮み、画面に収まらなければ残りの高さでスクロールする */
export const GearList: FC<Props> = ({ children }) => (
  <ScrollView
    style={styles.scroll}
    contentContainerStyle={styles.list}
    showsVerticalScrollIndicator={false}
  >
    {children}
  </ScrollView>
);

const styles = StyleSheet.create({
  scroll: { flexGrow: 0, maxWidth: 360, width: "92%" },
  list: { alignItems: "stretch", gap: 8 },
});
