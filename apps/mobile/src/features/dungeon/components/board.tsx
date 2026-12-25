import { Canvas, Circle, Rect } from "@shopify/react-native-skia";
import type { FC } from "react";
import type { BoardView } from "../transform";

type Props = {
  /** transformBoard で px に並べ終えた盤面 */
  view: BoardView;
};

/** 盤面のマスと、見えている敵・プレイヤーを Skia で描く */
export const Board: FC<Props> = ({ view }) => (
  <Canvas style={{ width: view.width, height: view.height }}>
    {view.cells.map((c) => (
      <Rect
        key={c.key}
        x={c.x + 0.5}
        y={c.y + 0.5}
        width={c.size - 1}
        height={c.size - 1}
        color={c.color}
      />
    ))}
    {view.actors.map((a) => (
      <Circle key={a.key} cx={a.cx} cy={a.cy} r={a.r} color={a.color} />
    ))}
  </Canvas>
);
