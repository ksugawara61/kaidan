import { useLoader } from "@react-three/fiber";
import { type FC, useMemo } from "react";
import {
  LinearFilter,
  NearestFilter,
  NoColorSpace,
  SRGBColorSpace,
  TextureLoader,
} from "three";
import { Stairs } from "./stairs";
import { TileLayer } from "./tile-layer";
import type { SceneView } from "./transform";

type Props = {
  /** マス（tiles）と、箱を使い回す数（capacity）、床の上面の高さ（floor） */
  view: Pick<SceneView, "tiles" | "capacity" | "floor">;
  /** 石の質感の画像（assets/terrain/stone*.png）の URI。色と凹凸 */
  textures: { stone: string; stoneNormal: string };
};

/**
 * 質感の画像の並び（scripts/terrain-textures.mjs が作る）。
 * 左上が床、右上が壁の側面、左下が壁の上面、右下が階段の段。v は画像の下が 0
 */
const FLOOR_FACE = { u: 0, v: 0.5, size: 0.5 };
const WALL_SIDE = { u: 0.5, v: 0.5, size: 0.5 };
const FACES = {
  floor: { top: FLOOR_FACE, side: FLOOR_FACE },
  wall: {
    top: { u: 0, v: 0, size: 0.5 },
    side: WALL_SIDE,
  },
  stair: { top: { u: 0.5, v: 0, size: 0.5 }, side: WALL_SIDE },
};

/**
 * 床・壁の箱の高さと、質感の画像に掛け合わせる色。壁は手前のキャラクターを隠しすぎない高さにする。
 * 探索済みで今は見えていないマスは暗く沈める
 */
const WALL = { height: 0.7, color: "#ffffff", remembered: "#38343f" };
const FLOOR = { color: "#d8d0cc", remembered: "#2e2a2c" };

/** 探索済みの床・壁・階段を並べる */
export const Terrain: FC<Props> = ({ view, textures }) => {
  const { tiles, capacity, floor } = view;
  const loaded = useLoader(TextureLoader, [
    textures.stone,
    textures.stoneNormal,
  ]);
  // ドット絵のキャラクターに合わせて、拡大は最近傍で行う。縮小は線形にしてちらつきを抑える
  const maps = useMemo(() => {
    const [color, normal] = loaded.map((source, i) => {
      const t = source.clone();
      t.magFilter = NearestFilter;
      t.minFilter = LinearFilter;
      t.generateMipmaps = false;
      t.colorSpace = i === 0 ? SRGBColorSpace : NoColorSpace;
      t.needsUpdate = true;
      return t;
    });
    return color && normal ? { color, normal } : undefined;
  }, [loaded]);
  if (!maps) return null;
  return (
    <>
      <TileLayer
        tiles={tiles.filter((t) => t.tile === "floor")}
        capacity={capacity}
        {...FLOOR}
        height={floor}
        maps={maps}
        faces={FACES.floor}
        turn
      />
      <TileLayer
        tiles={tiles.filter((t) => t.tile === "wall")}
        capacity={capacity}
        {...WALL}
        maps={maps}
        faces={FACES.wall}
        castShadow
      />
      {tiles
        .filter((t) => t.tile === "stairs")
        .map((t) => (
          <Stairs
            key={`${t.x}:${t.y}`}
            tile={t}
            floor={floor}
            maps={maps}
            faces={FACES}
          />
        ))}
    </>
  );
};
