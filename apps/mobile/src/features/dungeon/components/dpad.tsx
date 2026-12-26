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
  /** 押した向きに 1 マス進む（敵がいれば攻撃） */
  onMove: (dir: Dir) => void;
  /** 長押しした向きに、手番を使わずに向き直る */
  onFace: (dir: Dir) => void;
  /** 中央のボタン。その場で 1 ターン待つ。長押しなら search が true で、周りの罠を探す */
  onWait: (search: boolean) => void;
};

/** 3×3 に並べる向きのボタン。中央は「待つ」 */
const ROWS = [
  [
    { dir: "up-left", label: "◤", name: "左上" },
    { dir: "up", label: "▲", name: "上" },
    { dir: "up-right", label: "◥", name: "右上" },
  ],
  [
    { dir: "left", label: "◀", name: "左" },
    undefined,
    { dir: "right", label: "▶", name: "右" },
  ],
  [
    { dir: "down-left", label: "◣", name: "左下" },
    { dir: "down", label: "▼", name: "下" },
    { dir: "down-right", label: "◢", name: "右下" },
  ],
] as const;

/** 画面上の 8 方向パッド。押した向きに 1 マス進み、長押しで向きだけ変え、中央でその場で待つ（長押しで罠を探す） */
export const DPad: FC<Props> = ({
  disabled,
  facing,
  onMove,
  onFace,
  onWait,
}) => (
  <View style={[styles.root, disabled && styles.disabled]}>
    {ROWS.map((row, y) => (
      <View key={y} style={styles.row}>
        {row.map((key) =>
          key ? (
            <DPadKey
              key={key.dir}
              label={key.label}
              accessibilityLabel={`${key.name}へ`}
              active={facing === key.dir}
              disabled={disabled}
              onPress={() => onMove(key.dir)}
              onLongPress={() => onFace(key.dir)}
            />
          ) : (
            <DPadKey
              key="wait"
              label="待つ"
              accessibilityLabel="その場で待つ"
              active={false}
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
  root: { alignItems: "center", gap: 4, paddingBottom: 12, paddingTop: 4 },
  disabled: { opacity: 0.4 },
  row: { flexDirection: "row", gap: 4 },
});
