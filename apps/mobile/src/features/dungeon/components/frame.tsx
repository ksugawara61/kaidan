import type { FC, ReactNode } from "react";
import { StyleSheet, View } from "react-native";

type Props = {
  children?: ReactNode;
  /** 盤面に重ねるときは中を薄くして、下の盤面を透かす */
  translucent: boolean;
};

/**
 * RPG のウィンドウ風の枠。黒・明るい縁・暗い縁を 1〜2 ドットずつ重ね、中を紺で塗る。
 * 絵を 9 分割して伸ばす代わりに View の枠線で描くので、どの大きさ・解像度でもドットがにじまない
 */
export const Frame: FC<Props> = ({ children, translucent }) => (
  <View style={styles.outer}>
    <View style={styles.edge}>
      <View style={[styles.inner, translucent && styles.translucent]}>
        <View style={styles.shine} />
        {children}
      </View>
    </View>
  </View>
);

const styles = StyleSheet.create({
  outer: {
    backgroundColor: "#000000",
    borderRadius: 6,
    padding: 1,
  },
  edge: {
    borderColor: "#e9e2c8",
    borderRadius: 5,
    borderWidth: 2,
  },
  inner: {
    backgroundColor: "rgba(20, 24, 58, 0.94)",
    borderColor: "#05050c",
    borderRadius: 3,
    borderWidth: 1,
    overflow: "hidden",
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  translucent: { backgroundColor: "rgba(16, 20, 48, 0.72)" },
  // 上の縁に沿って明るい帯を引き、ガラスのような光沢を出す
  shine: {
    backgroundColor: "rgba(255, 255, 255, 0.07)",
    height: 10,
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
  },
});
