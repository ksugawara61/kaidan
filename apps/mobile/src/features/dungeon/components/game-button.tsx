import type { FC } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";
import { Icon } from "./icon";

type Props = {
  /** アイコンの名前（icon.tsx の ICONS のキー）。文字は出さないので、何をするボタンかは accessibilityLabel に書く */
  icon:
    | "arrow"
    | "arrow-diagonal"
    | "wait"
    | "attack"
    | "bag"
    | "turn"
    | "descend"
    | "pickup"
    | "skill";
  /** アイコンを時計回りに回す角度（0・90・180・270）。8 方向のパッドは 2 つの矢印を回して使う */
  rotate: number;
  accessibilityLabel: string;
  /** 直径（px） */
  size: number;
  /** 色。plain は半透明の黒、toggle は向きのモード、attack は赤、gold は降りる・拾う */
  tone: "plain" | "toggle" | "attack" | "gold";
  /** 縁を金色にして目立たせる（プレイヤーの向き・向きのモードが入っている） */
  active: boolean;
  disabled: boolean;
  /** アイコンの大きさ（px）。16x16 のドット絵なので 16 の倍数にするとドットがそろう */
  iconSize: number;
  onPress: () => void;
  /** 長押し。渡さなければ長押しも普通の押下になる */
  onLongPress?: () => void;
};

/** ボタンの面・下の厚み・縁の色。面は半透明にして下の盤面を透かす */
const TONES = {
  plain: ["rgba(34, 38, 64, 0.72)", "rgba(6, 6, 14, 0.8)", "#8d92b8"],
  toggle: ["rgba(36, 92, 140, 0.85)", "rgba(8, 30, 54, 0.9)", "#9fd8ff"],
  attack: ["rgba(196, 58, 46, 0.9)", "rgba(90, 16, 12, 0.95)", "#ffb3a6"],
  gold: ["rgba(214, 164, 52, 0.92)", "rgba(96, 62, 8, 0.95)", "#ffe9a6"],
} as const;

/** 押すと短く沈む */
const PRESS_MOTION = {
  transitionDuration: 70,
  transitionProperty: "transform",
} as const;

/** 押していないときの面の浮き（px）。押すと沈んで下の厚みに重なる */
const DEPTH = 4;

/**
 * 盤面に重ねる丸いボタン。真ん中にドット絵のアイコンを置き、黒い縁と明るい縁、上半分の光沢、下に厚みを付け、
 * 押すと面が沈む（Reanimated の CSS トランジション）
 */
export const GameButton: FC<Props> = ({
  icon,
  rotate,
  accessibilityLabel,
  size,
  tone,
  active,
  disabled,
  iconSize,
  onPress,
  onLongPress,
}) => (
  <Pressable
    accessibilityLabel={accessibilityLabel}
    accessibilityRole="button"
    disabled={disabled}
    style={{
      width: size,
      height: size + DEPTH,
      outlineWidth: 0,
    }}
    onPress={onPress}
    onLongPress={onLongPress}
  >
    {({ pressed }) => (
      <>
        <View
          style={[
            styles.side,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              backgroundColor: TONES[tone][1],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.face,
            PRESS_MOTION,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              backgroundColor: TONES[tone][0],
              borderColor: active ? "#ffd84a" : TONES[tone][2],
              transform: [{ translateY: pressed ? DEPTH : 0 }],
            },
          ]}
        >
          <View style={[styles.shine, { borderRadius: size / 2 }]} />
          <Icon name={icon} rotate={rotate} size={iconSize} />
        </Animated.View>
      </>
    )}
  </Pressable>
);

const styles = StyleSheet.create({
  side: {
    borderColor: "#000000",
    borderWidth: 2,
    left: 0,
    position: "absolute",
    top: DEPTH,
  },
  face: {
    alignItems: "center",
    borderWidth: 2,
    justifyContent: "center",
    outlineColor: "#000000",
    outlineStyle: "solid",
    outlineWidth: 1,
    overflow: "hidden",
  },
  // 上半分の光沢
  shine: {
    backgroundColor: "rgba(255, 255, 255, 0.16)",
    height: "48%",
    left: 2,
    position: "absolute",
    right: 2,
    top: 1,
  },
});
