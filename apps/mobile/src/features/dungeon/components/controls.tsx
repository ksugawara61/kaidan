import type { FC } from "react";
import { StyleSheet, View } from "react-native";
import { GameButton } from "./game-button";

type Props = {
  /** 冒険が終わった（押せなくする） */
  over: boolean;
  /** 向きを変えるだけのモード。パッドを押しても歩かず、その方向を向く */
  turning: boolean;
  /** 持ち物の画面を開く */
  onInventory: () => void;
  /** 向きを変えるだけのモードを切り替える */
  onTurn: () => void;
};

/** 攻撃のボタンの左。持ち物（袋）のボタンと、向きを変えるだけのモード（回る矢印）の切り替え（入っていると青く光る） */
export const Controls: FC<Props> = ({ over, turning, onInventory, onTurn }) => (
  <View style={[styles.root, over && styles.disabled]}>
    <GameButton
      icon="bag"
      rotate={0}
      accessibilityLabel="持ち物"
      size={52}
      tone="plain"
      active={false}
      disabled={over}
      iconSize={32}
      onPress={() => onInventory()}
    />
    <GameButton
      icon="turn"
      rotate={0}
      accessibilityLabel={
        turning ? "向きを変えるだけをやめる" : "向きを変えるだけにする"
      }
      size={52}
      tone={turning ? "toggle" : "plain"}
      active={turning}
      disabled={over}
      iconSize={32}
      onPress={onTurn}
    />
  </View>
);

const styles = StyleSheet.create({
  root: { gap: 6 },
  disabled: { opacity: 0.4 },
});
