import type { GameState } from "@kaidan/core";
import { useLoader } from "@react-three/fiber";
import { useMemo } from "react";
import {
  LinearFilter,
  NearestFilter,
  SRGBColorSpace,
  TextureLoader,
} from "three";
import { transformMat } from "./transform";

export type Params = {
  /** 店（風呂敷の位置）と、見えているマス・探索済みのマス */
  state: Pick<GameState, "shop" | "map" | "visible" | "explored">;
  /** 床の上面の高さ。布はそのすぐ上に敷く */
  floor: number;
  /** 風呂敷の絵（assets/terrain/furoshiki.png）の URI */
  texture: string;
};

/** 床の上に浮かせる高さ。床と同じ高さだと面がちらつく */
const LIFT = 0.004;
/** 見えているときと、探索済みで今は見えていないときに絵へ掛け合わせる色（床の暗さにそろえる） */
const COLORS = { lit: "#ffffff", remembered: "#3a3638" };

/** 風呂敷の絵を読み込み、敷く所を決める。店がないか、まだ見ていなければ mat は undefined */
export const useService = ({ state, floor, texture }: Params) => {
  const loaded = useLoader(TextureLoader, texture);
  // 布はドット絵なので、拡大は最近傍で貼る
  const map = useMemo(() => {
    const t = loaded.clone();
    // iOS（R3F の native 版）は読んだ絵に isDataTexture を付けて expo-gl に渡すが、clone は写さないので付け直す
    if ("isDataTexture" in loaded)
      Object.assign(t, { isDataTexture: loaded.isDataTexture });
    t.magFilter = NearestFilter;
    t.minFilter = LinearFilter;
    t.generateMipmaps = false;
    t.colorSpace = SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  }, [loaded]);
  const mat = transformMat(state);

  return {
    map,
    mat,
    height: floor + LIFT,
    color: mat?.lit ? COLORS.lit : COLORS.remembered,
  };
};
