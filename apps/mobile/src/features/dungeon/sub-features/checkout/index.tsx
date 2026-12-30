import type { FC } from "react";
import { StyleSheet, View } from "react-native";
import { Checkout as CheckoutWindow } from "../../components/checkout";
import { type Params as Props, useService } from "./service";

/**
 * 盤面とボタン（children）の上に、店主の確認の窓を重ねる。
 * 確かめているあいだは窓の外を暗くして押せなくし、払う・戻る・払わずに出るから選ばせる
 */
export const Checkout: FC<Props> = (props) => {
  const s = useService(props);

  return (
    <View style={styles.root}>
      {s.children}
      {s.checkout && (
        <CheckoutWindow {...s.checkout} onAnswer={s.handleAnswer} />
      )}
    </View>
  );
};

const styles = StyleSheet.create({ root: { flex: 1 } });
