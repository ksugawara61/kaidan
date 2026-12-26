import type { FC } from "react";
import { Stairs } from "./stairs";
import { TileLayer } from "./tile-layer";
import type { SceneView } from "./transform";

type Props = {
  tiles: SceneView["tiles"];
  /** マスの箱を使い回す数 */
  capacity: number;
  /** 床の上面の高さ */
  floor: number;
};

/** 床・壁の箱の高さ。壁は手前のキャラクターを隠しすぎない高さにする */
const WALL = { height: 0.7, color: "#8d8798", remembered: "#2c2a33" };
const FLOOR = { color: "#6b5f5a", remembered: "#211e22" };

/** 探索済みの床・壁・階段を並べる */
export const Terrain: FC<Props> = ({ tiles, capacity, floor }) => (
  <>
    <TileLayer
      tiles={tiles.filter((t) => t.tile === "floor")}
      capacity={capacity}
      {...FLOOR}
      height={floor}
      checker
    />
    <TileLayer
      tiles={tiles.filter((t) => t.tile === "wall")}
      capacity={capacity}
      {...WALL}
      castShadow
    />
    {tiles
      .filter((t) => t.tile === "stairs")
      .map((t) => (
        <Stairs key={`${t.x}:${t.y}`} tile={t} floor={floor} />
      ))}
  </>
);
