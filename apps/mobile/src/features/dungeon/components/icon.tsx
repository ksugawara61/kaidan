import type { FC } from "react";
import { Image } from "react-native";

type Props = {
  name:
    | "arrow"
    | "arrow-diagonal"
    | "wait"
    | "attack"
    | "bag"
    | "turn"
    | "descend"
    | "pickup"
    | "skill"
    | "plus"
    | "shot-arrow"
    | "fireball"
    | "gust"
    | "lull"
    | "thunder"
    | "pray"
    | "smash"
    | "sweep"
    | "roar"
    | "violet-staff"
    | "crooked-staff";
  /** 時計回りに回す角度（0・90・180・270）。8 方向のパッドは 2 つの矢印を回して使う */
  rotate: number;
  /** 大きさ（px）。16x16 のドット絵なので 16 の倍数にするとドットがそろう */
  size: number;
};

/** 自作のドット絵のアイコン（scripts/ui-icons.mjs で作る。16x16 を 6 倍に広げたもの） */
const ICONS = {
  arrow: require("../../../../assets/icons/arrow.png"),
  "arrow-diagonal": require("../../../../assets/icons/arrow-diagonal.png"),
  wait: require("../../../../assets/icons/wait.png"),
  attack: require("../../../../assets/icons/attack.png"),
  bag: require("../../../../assets/icons/bag.png"),
  turn: require("../../../../assets/icons/turn.png"),
  descend: require("../../../../assets/icons/descend.png"),
  pickup: require("../../../../assets/icons/pickup.png"),
  skill: require("../../../../assets/icons/skill.png"),
  plus: require("../../../../assets/icons/plus.png"),
  "shot-arrow": require("../../../../assets/icons/shot-arrow.png"),
  fireball: require("../../../../assets/icons/fireball.png"),
  gust: require("../../../../assets/icons/gust.png"),
  lull: require("../../../../assets/icons/lull.png"),
  thunder: require("../../../../assets/icons/thunder.png"),
  pray: require("../../../../assets/icons/pray.png"),
  smash: require("../../../../assets/icons/smash.png"),
  sweep: require("../../../../assets/icons/sweep.png"),
  roar: require("../../../../assets/icons/roar.png"),
  "violet-staff": require("../../../../assets/icons/violet-staff.png"),
  "crooked-staff": require("../../../../assets/icons/crooked-staff.png"),
} as const;

/**
 * 操作のドット絵のアイコン。arrow（上）・arrow-diagonal（右上）・wait（砂時計）・attack（剣）・
 * bag（袋）・turn（回る矢印）・descend（下りの階段）・pickup（下向きの矢印と受け皿）・skill（きらめき）。
 * ショートカットには plus（空の枠）・shot-arrow（木の矢）・杖の見た目ごとの絵（violet-staff・crooked-staff）と、技ごとの絵（技の種類と同じ名前）
 */
export const Icon: FC<Props> = ({ name, rotate, size }) => (
  <Image
    source={ICONS[name]}
    style={{
      width: size,
      height: size,
      transform: [{ rotate: `${rotate}deg` }],
    }}
  />
);
