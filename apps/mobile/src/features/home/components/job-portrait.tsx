import type { FC } from "react";
import { Image } from "react-native";

type Props = {
  job: "swordsman" | "warrior" | "mage" | "priest";
  /** 大きさ（px）。32x32 のドット絵なので 32 の倍数にするとドットがそろう */
  size: number;
};

/** 職業ごとの姿（scripts/hero-sprites.mjs が盤面の絵と同じ部品で作る。32x32 を 4 倍に広げたもの） */
const PORTRAITS = {
  swordsman: require("../../../../assets/sprites/jobs/swordsman.png"),
  warrior: require("../../../../assets/sprites/jobs/warrior.png"),
  mage: require("../../../../assets/sprites/jobs/mage.png"),
  priest: require("../../../../assets/sprites/jobs/priest.png"),
} as const;

/** 職業を選ぶ画面に出す、その職業の姿（下向きの待機の 1 コマ目） */
export const JobPortrait: FC<Props> = ({ job, size }) => (
  <Image
    accessibilityIgnoresInvertColors
    source={PORTRAITS[job]}
    style={{ width: size, height: size }}
  />
);
