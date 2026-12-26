import type { FC } from "react";
import { StyleSheet, View } from "react-native";
import { DPadKey } from "./dpad-key";

/** 8 方向（core の Dir と同じ文字列） */
type Dir =
  | "up"
  | "down"
  | "left"
  | "right"
  | "up-left"
  | "up-right"
  | "down-left"
  | "down-right";

type Props = {
  /** 力尽きたあとは押せなくする */
  disabled: boolean;
  /** プレイヤーの向き。そのボタンを明るくする */
  facing: Dir;
  /** 向きを変えるだけのモード。ボタンの色を変え、押しても歩かないことを見せる */
  turning: boolean;
  /**
   * 押した向きに 1 マス進む（敵がいれば殴らずに向くだけ）。向きを変えるだけのモードなら向きだけ変える。
   * 長押しは face が true で、手番を使わずに向き直る
   */
  onMove: (dir: Dir, face?: boolean) => void;
  /** 中央のボタン。その場で 1 ターン待つ。長押しなら search が true で、周りの罠を探す */
  onWait: (search: boolean) => void;
};

/**
 * 3×3 に並べる向きのボタン。中央は「待つ」（砂時計）。
 * 矢印は上向き（arrow）と右上向き（arrow-diagonal）の 2 つを、時計回りに rotate 度回して使う
 */
const ROWS = [
  [
    { dir: "up-left", icon: "arrow-diagonal", rotate: 270, name: "左上" },
    { dir: "up", icon: "arrow", rotate: 0, name: "上" },
    { dir: "up-right", icon: "arrow-diagonal", rotate: 0, name: "右上" },
  ],
  [
    { dir: "left", icon: "arrow", rotate: 270, name: "左" },
    undefined,
    { dir: "right", icon: "arrow", rotate: 90, name: "右" },
  ],
  [
    { dir: "down-left", icon: "arrow-diagonal", rotate: 180, name: "左下" },
    { dir: "down", icon: "arrow", rotate: 180, name: "下" },
    { dir: "down-right", icon: "arrow-diagonal", rotate: 90, name: "右下" },
  ],
] as const;

/** 画面上の 8 方向パッド。押した向きに 1 マス進み（向きのモードか長押しなら向きだけ変え）、中央でその場で待つ（長押しで罠を探す） */
export const DPad: FC<Props> = ({
  disabled,
  facing,
  turning,
  onMove,
  onWait,
}) => (
  <View style={[styles.root, disabled && styles.disabled]}>
    {ROWS.map((row, y) => (
      <View key={y} style={styles.row}>
        {row.map((key) =>
          key ? (
            <DPadKey
              key={key.dir}
              icon={key.icon}
              rotate={key.rotate}
              accessibilityLabel={
                turning ? `${key.name}を向く` : `${key.name}へ`
              }
              active={facing === key.dir}
              turning={turning}
              disabled={disabled}
              onPress={() => onMove(key.dir)}
              onLongPress={() => onMove(key.dir, true)}
            />
          ) : (
            <DPadKey
              key="wait"
              icon="wait"
              rotate={0}
              accessibilityLabel="その場で待つ（長押しで罠を探す）"
              active={false}
              turning={false}
              disabled={disabled}
              onPress={() => onWait(false)}
              onLongPress={() => onWait(true)}
            />
          ),
        )}
      </View>
    ))}
  </View>
);

const styles = StyleSheet.create({
  root: { alignItems: "center", gap: 2 },
  disabled: { opacity: 0.4 },
  row: { flexDirection: "row", gap: 4 },
});
