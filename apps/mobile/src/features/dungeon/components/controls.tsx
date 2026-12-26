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

/** 攻撃のボタンの左。持ち物のボタンと、向きを変えるだけのモードの切り替え（入っていると青く光る） */
export const Controls: FC<Props> = ({ over, turning, onInventory, onTurn }) => (
  <View style={[styles.root, over && styles.disabled]}>
    <GameButton
      label="持ち物"
      accessibilityLabel="持ち物"
      size={52}
      wide={false}
      tone="plain"
      active={false}
      disabled={over}
      fontSize={12}
      onPress={() => onInventory()}
    />
    <GameButton
      label="向き"
      accessibilityLabel={
        turning ? "向きを変えるだけをやめる" : "向きを変えるだけにする"
      }
      size={52}
      wide={false}
      tone={turning ? "toggle" : "plain"}
      active={turning}
      disabled={over}
      fontSize={12}
      onPress={onTurn}
    />
  </View>
);

const styles = StyleSheet.create({
  root: { gap: 6 },
  disabled: { opacity: 0.4 },
});
