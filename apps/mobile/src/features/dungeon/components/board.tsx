import { tileIndex } from "@kaidan/core";
import type { Enemy, FloorMap, Pos } from "@kaidan/core";
import { Canvas, Circle, Rect } from "@shopify/react-native-skia";
import type { FC } from "react";
import {
  cameraOrigin,
  ENEMY_COLORS,
  PLAYER_COLOR,
  VIEW,
  viewCells,
} from "../transform";

type Props = {
  map: FloorMap;
  visible: readonly boolean[];
  explored: readonly boolean[];
  player: Pos;
  enemies: readonly Enemy[];
  /** 盤面の幅（px）。マスの大きさはここから決める */
  width: number;
};

/** プレイヤーを中心に VIEW の範囲のマスと、見えている敵を Skia で描く */
export const Board: FC<Props> = ({
  map,
  visible,
  explored,
  player,
  enemies,
  width,
}) => {
  const size = Math.floor(width / VIEW.cols);
  const origin = cameraOrigin(player, map);
  const cells = viewCells(map, visible, explored, player);
  const center = (p: Pos) => ({
    cx: (p.x - origin.x) * size + size / 2,
    cy: (p.y - origin.y) * size + size / 2,
  });
  return (
    <Canvas style={{ width: size * VIEW.cols, height: size * VIEW.rows }}>
      {cells.map((c) => (
        <Rect
          key={c.key}
          x={c.x * size + 0.5}
          y={c.y * size + 0.5}
          width={size - 1}
          height={size - 1}
          color={c.color}
        />
      ))}
      {enemies
        .filter((e) => visible[tileIndex(map, e.pos)])
        .map((e) => (
          <Circle
            key={e.id}
            {...center(e.pos)}
            r={size * 0.35}
            color={ENEMY_COLORS[e.kind]}
          />
        ))}
      <Circle {...center(player)} r={size * 0.38} color={PLAYER_COLOR} />
    </Canvas>
  );
};
