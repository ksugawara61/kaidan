import type { FC, ReactNode } from "react";
import { StyleSheet, Text } from "react-native";

type Props = {
  children?: ReactNode;
  /** 文字の大きさ（px）。ドットがつぶれないよう 12・16・20 などを使う */
  size: number;
  /** 文字の色 */
  color: string;
};

/**
 * ゲームの文字。ドット風のフォント（DotGothic16）に、黒い影を右下へ 1 ドットずらして重ね、
 * 盤面や枠の上でも読めるようにする
 */
export const GameText: FC<Props> = ({ children, size, color }) => (
  <Text style={[styles.text, { color, fontSize: size, lineHeight: size + 4 }]}>
    {children}
  </Text>
);

const styles = StyleSheet.create({
  text: {
    fontFamily: "DotGothic16",
    textShadowColor: "#000000",
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 0,
  },
});
