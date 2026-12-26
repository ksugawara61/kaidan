import type { FC } from "react";
import { type Params as Props, useService } from "./service";
import { Stairs } from "./sub-features/stairs";
import { TileLayer } from "./sub-features/tile-layer";

/** 探索済みの床・壁・階段を並べる */
export const Terrain: FC<Props> = (props) => {
  const {
    maps,
    floors,
    walls,
    stairs,
    capacity,
    floor,
    faces,
    floorLook,
    wallLook,
  } = useService(props);

  if (!maps) return null;

  return (
    <>
      <TileLayer
        tiles={floors}
        capacity={capacity}
        {...floorLook}
        height={floor}
        maps={maps}
        faces={faces.floor}
        turn
      />
      <TileLayer
        tiles={walls}
        capacity={capacity}
        {...wallLook}
        maps={maps}
        faces={faces.wall}
        castShadow
      />
      {stairs.map((t) => (
        <Stairs
          key={`${t.x}:${t.y}`}
          tile={t}
          floor={floor}
          maps={maps}
          faces={faces}
        />
      ))}
    </>
  );
};
