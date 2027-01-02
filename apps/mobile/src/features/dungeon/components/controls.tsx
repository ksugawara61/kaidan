import type { FC } from "react";
import { StyleSheet, View } from "react-native";
import { GameButton } from "./game-button";
import { SkillButton } from "./skill-button";

type Props = {
  /** 冒険が終わった（押せなくする） */
  over: boolean;
  /** 向きを変えるだけのモード。パッドを押しても歩かず、その方向を向く */
  turning: boolean;
  /** 持ち物の画面を開く */
  onInventory: () => void;
  /** 向きを変えるだけのモードを切り替える */
  onTurn: () => void;
  /** 職業の技がある（持ち物の上に「技」を出す） */
  skills: boolean;
  /** 技の画面を開く */
  onSkills: () => void;
};

/**
 * 攻撃のボタンの左の縦の列。上から「技」（きらめき。技のある職業だけ）、持ち物（袋）、
 * 向きを変えるだけのモード（回る矢印）の切り替え（入っていると青く光る）。
 * 技を攻撃の横でなくこの列に積むので、右下のボタンの幅は職業によらず 140 で、幅 320 の画面でも十字キーの横に収まる
 */
export const Controls: FC<Props> = ({
  over,
  turning,
  onInventory,
  onTurn,
  skills,
  onSkills,
}) => (
  <View style={[styles.root, over && styles.disabled]}>
    {skills && <SkillButton disabled={over} onPress={onSkills} />}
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
