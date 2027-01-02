import type { Dungeon, Floor } from "@kaidan/core";
import { useLoader } from "@react-three/fiber";
import { useMemo } from "react";
import {
  LinearFilter,
  NearestFilter,
  NoColorSpace,
  SRGBColorSpace,
  TextureLoader,
} from "three";
import { transformTerrainLook, transformTiles } from "./transform";

export type Params = {
  /** マップと、見えているマス・探索済みのマス */
  state: Pick<Floor, "map" | "visible" | "explored">;
  /** 床の上面の高さ */
  floor: number;
  /** ダンジョン（床と壁の色合いが変わる） */
  dungeon: Dungeon;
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
 * 石の質感の画像を読み込み、探索済みのマスを床・壁・階段に分ける。
 * 箱はマップのマスの数（capacity）だけ用意して使い回す。画像がそろうまで maps は undefined
 */
export const useService = ({ state, floor, dungeon, textures }: Params) => {
  const loaded = useLoader(TextureLoader, [
    textures.stone,
    textures.stoneNormal,
  ]);
  // ドット絵のキャラクターに合わせて、拡大は最近傍で行う。縮小は線形にしてちらつきを抑える
  const maps = useMemo(() => {
    const [color, normal] = loaded.map((source, i) => {
      const t = source.clone();
      // iOS（R3F の native 版）は読んだ絵に isDataTexture を付けて expo-gl に渡すが、clone は写さないので付け直す
      if ("isDataTexture" in source)
        Object.assign(t, { isDataTexture: source.isDataTexture });
      t.magFilter = NearestFilter;
      t.minFilter = LinearFilter;
      t.generateMipmaps = false;
      t.colorSpace = i === 0 ? SRGBColorSpace : NoColorSpace;
      t.needsUpdate = true;
      return t;
    });
    return color && normal ? { color, normal } : undefined;
  }, [loaded]);
  const tiles = transformTiles(state);
  const look = transformTerrainLook(dungeon);

  return {
    maps,
    floors: tiles.filter((t) => t.tile === "floor"),
    walls: tiles.filter((t) => t.tile === "wall"),
    stairs: tiles.filter((t) => t.tile === "stairs"),
    capacity: state.map.width * state.map.height,
    floor,
    faces: FACES,
    floorLook: look.floor,
    wallLook: look.wall,
  };
};
