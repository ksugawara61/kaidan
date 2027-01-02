import type { FC } from "react";
import { Image } from "react-native";

type Props = {
  boss: "horned-beast" | "ash-dragon" | "moss-toad" | "frost-wolf";
  /** まだ倒していない（形だけの影を出す） */
  shadow: boolean;
  /** 大きさ（px）。64x64 のドット絵を 3 倍にした絵なので、192 の約数か倍数にするとドットがそろう */
  size: number;
};

/**
 * ボスの姿（scripts/boss-sprites.mjs が盤面の絵と同じ部品で作る。横向きの待機の 1 コマ目を 3 倍にしたもの）と、
 * 同じ形を 1 色で塗った影
 */
const PORTRAITS = {
  "horned-beast": require("../../../../assets/sprites/bosses/horned-beast.png"),
  "ash-dragon": require("../../../../assets/sprites/bosses/ash-dragon.png"),
  "moss-toad": require("../../../../assets/sprites/bosses/moss-toad.png"),
  "frost-wolf": require("../../../../assets/sprites/bosses/frost-wolf.png"),
} as const;
const SHADOWS = {
  "horned-beast": require("../../../../assets/sprites/bosses/horned-beast-shadow.png"),
  "ash-dragon": require("../../../../assets/sprites/bosses/ash-dragon-shadow.png"),
  "moss-toad": require("../../../../assets/sprites/bosses/moss-toad-shadow.png"),
  "frost-wolf": require("../../../../assets/sprites/bosses/frost-wolf-shadow.png"),
} as const;

/** 討伐レポート・討伐図鑑に出すボスの姿。まだ倒していないボスは影 */
export const BossPortrait: FC<Props> = ({ boss, shadow, size }) => (
  <Image
    accessibilityIgnoresInvertColors
    source={shadow ? SHADOWS[boss] : PORTRAITS[boss]}
    style={{ width: size, height: size }}
  />
);
