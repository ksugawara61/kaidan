import { useEffect, useMemo } from "react";
import { DoubleSide, NearestFilter, SRGBColorSpace, type Texture } from "three";
import type { SpriteUvView } from "./transform";

export type Params = {
  /** 絵の並んだ画像 */
  texture: Texture;
  /** 画像のどの絵を貼るか */
  uv: SpriteUvView;
  /** 板の一辺（マス） */
  size: number;
  /** 光を受けず、壁より手前に描く（ダメージの数字） */
  overlay?: boolean;
  /** 絵に掛け合わせる色（overlay の数字の色、状態異常の色） */
  color?: string;
  /**
   * 壁より手前に重ねる描き順。渡すと深さで隠されず、小さい順に描く。
   * カメラへ倒した板の上端は奥のマスに入り込むので、奥の壁に頭が刺さらないようにする
   */
  layer?: number;
};

/** 画像から uv の絵だけを切り出した質感を作り、外したら捨てる。拡大は最近傍で行う */
export const useService = ({
  texture,
  uv,
  size,
  overlay,
  color,
  layer,
}: Params) => {
  const map = useMemo(() => {
    const t = texture.clone();
    // iOS（R3F の native 版）は読んだ絵に isDataTexture を付けて expo-gl に渡すが、clone は写さないので付け直す
    if ("isDataTexture" in texture)
      Object.assign(t, { isDataTexture: texture.isDataTexture });
    t.offset.set(uv.offsetX, uv.offsetY);
    t.repeat.set(uv.repeatX, uv.repeatY);
    t.magFilter = NearestFilter;
    t.minFilter = NearestFilter;
    t.generateMipmaps = false;
    t.colorSpace = SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  }, [texture, uv.offsetX, uv.offsetY, uv.repeatX, uv.repeatY]);
  useEffect(() => () => map.dispose(), [map]);

  return {
    map,
    size,
    overlay,
    color,
    renderOrder: overlay ? 10 : (layer ?? 0),
    depthTest: layer === undefined,
    side: DoubleSide,
  };
};
