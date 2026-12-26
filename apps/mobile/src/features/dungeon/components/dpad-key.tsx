import type { FC } from "react";
import { GameButton } from "./game-button";

type Props = {
  label: string;
  accessibilityLabel: string;
  /** プレイヤーが向いている方向のボタン */
  active: boolean;
  /** 向きを変えるだけのモード（押しても歩かない） */
  turning: boolean;
  disabled: boolean;
  onPress: () => void;
  /** 長押し。渡さなければ長押しも普通の押下になる */
  onLongPress?: () => void;
};

/** 8 方向パッドの 1 つのボタン。向いている方向は縁が金色になり、向きのモードでは青くなる */
export const DPadKey: FC<Props> = ({
  label,
  accessibilityLabel,
  active,
  turning,
  disabled,
  onPress,
  onLongPress,
}) => (
  <GameButton
    label={label}
    accessibilityLabel={accessibilityLabel}
    size={48}
    wide={false}
    tone={turning ? "toggle" : "plain"}
    active={active}
    disabled={disabled}
    fontSize={16}
    onPress={onPress}
    onLongPress={onLongPress}
  />
);
