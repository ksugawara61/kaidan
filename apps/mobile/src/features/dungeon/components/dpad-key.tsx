import type { FC } from "react";
import { GameButton } from "./game-button";

type Props = {
  /** 矢印（arrow・arrow-diagonal を rotate 度回す）か、中央の待つ（wait） */
  icon: "arrow" | "arrow-diagonal" | "wait";
  rotate: number;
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
  icon,
  rotate,
  accessibilityLabel,
  active,
  turning,
  disabled,
  onPress,
  onLongPress,
}) => (
  <GameButton
    icon={icon}
    rotate={rotate}
    accessibilityLabel={accessibilityLabel}
    size={48}
    tone={turning ? "toggle" : "plain"}
    active={active}
    disabled={disabled}
    iconSize={32}
    onPress={onPress}
    onLongPress={onLongPress}
  />
);
