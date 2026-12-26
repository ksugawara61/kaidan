import type { FC } from "react";
import { StyleSheet, View } from "react-native";

type Props = {
  /** マップの大きさ（マス） */
  cols: number;
  rows: number;
  /** 探索済みの床の四角（マス単位、同じ位置の値で 1 つの四角） */
  areaX: number[];
  areaY: number[];
  areaW: number[];
  areaH: number[];
  /** 印の位置と種類（stairs・item・enemy・player）。後ろのものほど上に描く */
  markX: number[];
  markY: number[];
  markKind: string[];
};

/** 1 マスの大きさ（px） */
const CELL = 3;

/** 印の色 */
const MARK_COLORS: Readonly<Record<string, string>> = {
  stairs: "#6fb3ff",
  item: "#f2c94c",
  enemy: "#ff5a5a",
  player: "#5dff8a",
};

/**
 * 盤面の右上に重ねる半透明のミニマップ。探索済みの部屋と通路、階段・道具・見えている敵・自分を出す。
 * 3D の盤面とは別の View なので、three.js の描画回数は増えない。触れても下の盤面のスワイプを邪魔しない
 */
export const Minimap: FC<Props> = ({
  cols,
  rows,
  areaX,
  areaY,
  areaW,
  areaH,
  markX,
  markY,
  markKind,
}) => (
  <View style={[styles.root, { width: cols * CELL, height: rows * CELL }]}>
    {areaX.map((x, i) => (
      <View
        key={`a${x}:${areaY[i]}`}
        style={[
          styles.area,
          {
            left: x * CELL,
            top: (areaY[i] ?? 0) * CELL,
            width: (areaW[i] ?? 0) * CELL,
            height: (areaH[i] ?? 0) * CELL,
          },
        ]}
      />
    ))}
    {markX.map((x, i) => (
      <View
        key={`m${i}`}
        style={[
          styles.mark,
          {
            left: x * CELL,
            top: (markY[i] ?? 0) * CELL,
            backgroundColor: MARK_COLORS[markKind[i] ?? ""],
          },
        ]}
      />
    ))}
  </View>
);

const styles = StyleSheet.create({
  root: {
    backgroundColor: "rgba(16, 20, 48, 0.6)",
    borderColor: "rgba(233, 226, 200, 0.7)",
    borderRadius: 3,
    borderWidth: 1,
    boxSizing: "content-box",
    opacity: 0.9,
    pointerEvents: "none",
  },
  area: { backgroundColor: "rgba(150, 158, 190, 0.5)", position: "absolute" },
  mark: { height: CELL, position: "absolute", width: CELL },
});
