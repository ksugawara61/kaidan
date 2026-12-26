import { type FC, useEffect, useMemo } from "react";
import { DoubleSide, NearestFilter, SRGBColorSpace, type Texture } from "three";
import type { UvView } from "./transform";

type Props = {
  /** 絵の並んだ画像 */
  texture: Texture;
  /** 画像のどの絵を貼るか */
  uv: UvView;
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

/** ドット絵の 1 枚を板に貼る。板の下端が原点に来るように置き、拡大は最近傍で行う */
export const Sprite: FC<Props> = ({
  texture,
  uv,
  size,
  overlay,
  color,
  layer,
}) => {
  const map = useMemo(() => {
    const t = texture.clone();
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
  return (
    <mesh position-y={size / 2} renderOrder={overlay ? 10 : (layer ?? 0)}>
      <planeGeometry args={[size, size]} />
      {overlay ? (
        <meshBasicMaterial
          map={map}
          color={color}
          alphaTest={0.5}
          depthTest={false}
          transparent
        />
      ) : (
        <meshStandardMaterial
          map={map}
          color={color}
          alphaTest={0.5}
          depthTest={layer === undefined}
          side={DoubleSide}
        />
      )}
    </mesh>
  );
};
