import { type FC, useEffect, useMemo } from "react";
import { BoxGeometry, BufferAttribute, Vector2 } from "three";

/** 質感の画像の中の 1 面の範囲（UV、0〜1。v は画像の下が 0） */
type Face = { u: number; v: number; size: number };

type Props = {
  /** 箱の高さ（マス） */
  height: number;
  /** 上面と側面に貼る、質感の画像の範囲 */
  faces: { top: Face; side: Face };
};

/** 質感の画像の 1 辺の画素数。面の端を半画素内側に寄せて、隣の面の絵がにじまないようにする */
const ATLAS = 64;
const INSET = 0.5 / ATLAS;
/** BoxGeometry の面の並び（+x, -x, +y, -y, +z, -z）。上面は 3 番目で、1 面に 4 頂点 */
const TOP_FACE = 2;
const FACE_VERTICES = 4;

/**
 * マスの箱の形（親の InstancedMesh の geometry になる）。上面と側面に質感の画像の別の範囲を貼る。
 * 側面は高さの分だけ絵を下から切り取り、石の大きさを上面とそろえる
 */
export const TileBox: FC<Props> = ({ height, faces }) => {
  const geometry = useMemo(() => {
    const box = new BoxGeometry(1, height, 1);
    const uv = box.attributes["uv"];
    if (!(uv instanceof BufferAttribute)) return box;
    const p = new Vector2();
    for (let i = 0; i < uv.count; i++) {
      const top = Math.floor(i / FACE_VERTICES) === TOP_FACE;
      const face = top ? faces.top : faces.side;
      const span = face.size - INSET * 2;
      p.fromBufferAttribute(uv, i);
      uv.setXY(
        i,
        face.u + INSET + p.x * span,
        face.v + INSET + p.y * (top ? 1 : height) * span,
      );
    }
    uv.needsUpdate = true;
    return box;
  }, [height, faces]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <primitive object={geometry} attach="geometry" />;
};
