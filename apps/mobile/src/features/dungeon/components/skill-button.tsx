import type { FC } from "react";
import { GameButton } from "./game-button";

type Props = {
  /** 冒険が終わった（押せなくする） */
  disabled: boolean;
  /** 技の画面を開く */
  onPress: () => void;
};

/** 持ち物のボタンの上に出す「技」（きらめき）。技のある職業（魔法使い・僧侶）だけが使う */
export const SkillButton: FC<Props> = ({ disabled, onPress }) => (
  <GameButton
    icon="skill"
    rotate={0}
    accessibilityLabel="技"
    size={52}
    tone="plain"
    active={false}
    disabled={disabled}
    iconSize={32}
    onPress={onPress}
  />
);
