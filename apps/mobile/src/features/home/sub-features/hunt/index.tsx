import type { FC } from "react";
import { StyleSheet, View } from "react-native";
import { HuntReport } from "../../components/hunt-report";
import { type Params as Props, useService } from "./service";

/**
 * ボスを倒した冒険の終わりに、いつもの結果（children）の前に討伐レポートを出す。倒れた冒険はすぐ結果を出す。
 * 閉じた直後は、閉じた指で結果のボタンを押さないよう、しばらく結果に触れさせない
 */
export const Hunt: FC<Props> = (props) => {
  const s = useService(props);

  if (s.covered) return <View style={styles.cover} />;

  return (
    <View pointerEvents={s.guarded ? "none" : "box-none"} style={styles.root}>
      {!s.view && s.children}
      {s.view && (
        <HuntReport
          {...s.view}
          stamped={s.stamped}
          measuring={s.measuring}
          done={s.done}
          still={s.still}
          onPress={s.handlePress}
        />
      )}
    </View>
  );
};

/** 画面全体を覆う */
const FILL = {
  bottom: 0,
  left: 0,
  position: "absolute",
  right: 0,
  top: 0,
} as const;

const styles = StyleSheet.create({
  root: FILL,
  cover: { ...FILL, backgroundColor: "#0b0b10f2" },
});
