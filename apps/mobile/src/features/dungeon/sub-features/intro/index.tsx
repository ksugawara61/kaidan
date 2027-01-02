import type { FC } from "react";
import { StyleSheet, View } from "react-native";
import { BossIntro } from "../../components/boss-intro";
import { type Params as Props, useService } from "./service";

/**
 * 画面（children）の上に、ボス階に着いたときの登場シーンを重ねる。上下に黒帯を下ろし、ボスの名前を出す。
 * 流しているあいだは画面全体を覆って手を進めさせず、触れると飛ばす
 */
export const Intro: FC<Props> = (props) => {
  const s = useService(props);

  return (
    <View style={styles.root}>
      {s.children}
      {s.intro && <BossIntro {...s.intro} onSkip={s.handleSkip} />}
    </View>
  );
};

const styles = StyleSheet.create({ root: { flex: 1 } });
