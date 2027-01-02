import type { FC } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";
import { GameText } from "./game-text";

type Props = {
  /** ボスの名前（「霜の大狼」） */
  name: string;
  /** ダンジョンの名前。ボスの名前の上に小さく出す */
  place: string;
  /** 上下の黒帯を下ろしている */
  framed: boolean;
  /** 名前を出している */
  named: boolean;
  /** 視差効果を減らす設定。黒帯と名前を動かさずに出し入れする */
  still: boolean;
  /** 画面に触れた（登場シーンを飛ばす） */
  onSkip: () => void;
};

/** 上下の黒帯の高さ（px）。上は HUD・ログ・ミニマップを、下はパッド・ボタン・ショートカットの枠を隠す */
const BAR = { top: 214, bottom: 212 } as const;

/** 黒帯と名前を出し入れする長さ（ミリ秒） */
const MOTION = { bar: 360, name: 280 } as const;

/**
 * ボスの登場シーンで盤面に重ねる、映画のような上下の黒帯とボスの名前。画面全体を覆い、
 * 触れると飛ばす（下のパッドやボタンには指が届かない）
 */
export const BossIntro: FC<Props> = ({
  name,
  place,
  framed,
  named,
  still,
  onSkip,
}) => (
  <Pressable
    accessibilityLabel="登場シーンを飛ばす"
    accessibilityRole="button"
    style={styles.cover}
    onPress={onSkip}
  >
    <Animated.View
      style={[
        styles.bar,
        styles.top,
        {
          height: framed ? BAR.top : 0,
          transitionDuration: still ? 0 : MOTION.bar,
          transitionProperty: "height",
        },
      ]}
    />
    <Animated.View
      style={[
        styles.title,
        {
          opacity: named ? 1 : 0,
          transform: [{ translateY: named || still ? 0 : 8 }],
          transitionDuration: still ? 0 : MOTION.name,
          transitionProperty: ["opacity", "transform"],
        },
      ]}
    >
      <GameText size={12} color="#c9c2a8">
        {place}
      </GameText>
      <View style={styles.rule} />
      <GameText size={32} color="#ffe9a6">
        {name}
      </GameText>
    </Animated.View>
    <Animated.View
      style={[
        styles.bar,
        styles.bottom,
        {
          height: framed ? BAR.bottom : 0,
          transitionDuration: still ? 0 : MOTION.bar,
          transitionProperty: "height",
        },
      ]}
    />
  </Pressable>
);

const styles = StyleSheet.create({
  cover: {
    bottom: 0,
    left: 0,
    outlineWidth: 0,
    position: "absolute",
    right: 0,
    top: 0,
  },
  bar: { backgroundColor: "#000000", left: 0, position: "absolute", right: 0 },
  top: { top: 0 },
  bottom: { bottom: 0 },
  // 名前は下の黒帯の少し上、画面の真ん中に
  title: {
    alignItems: "center",
    bottom: BAR.bottom + 16,
    left: 0,
    position: "absolute",
    right: 0,
  },
  // ダンジョンの名前とボスの名前のあいだの細い線
  rule: {
    backgroundColor: "#c9a44a",
    height: 2,
    marginVertical: 4,
    width: 120,
  },
});
