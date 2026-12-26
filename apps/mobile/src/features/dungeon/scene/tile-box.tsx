import { type FC, useEffect, useMemo } from "react";
import { BoxGeometry, BufferAttribute, Vector2 } from "three";

/** 質感の画像の中の 1 面の範囲（UV、0〜1。v は画像の下が 0） */
type Face = { u: number; v: number; size: number };

type Props = {
  /** 箱の幅・高さ・奥行き（マス） */
  size: readonly [width: number, height: number, depth: number];
  /** 上面と側面に貼る、質感の画像の範囲 */
  faces: { top: Face; side: Face };
};

/** 質感の画像の 1 辺の画素数。面の端を半画素内側に寄せて、隣の面の絵がにじまないようにする */
const ATLAS = 64;
const INSET = 0.5 / ATLAS;
/** BoxGeometry の面の並び（+x, -x, +y, -y, +z, -z）。上面は 3 番目で、1 面に 4 頂点 */
const TOP_FACE = 2;
const FACE_VERTICES = 4;
/** 面ごとに、絵の横（u）と縦（v）が箱の幅・高さ・奥行き（size の添字）のどれに当たるか */
const FACE_AXES: readonly (readonly [u: number, v: number])[] = [
  [2, 1],
  [2, 1],
  [0, 2],
  [0, 2],
  [0, 1],
  [0, 1],
];

/**
 * 箱の形（親の mesh の geometry になる）。上面と側面に質感の画像の別の範囲を貼る。
 * 1 マスで絵 1 枚になるように、面の大きさの分だけ絵を左下から切り取り、石の大きさをどの箱でもそろえる
 */
export const TileBox: FC<Props> = ({ size: [width, height, depth], faces }) => {
  const geometry = useMemo(() => {
    const dims = [width, height, depth];
    const box = new BoxGeometry(width, height, depth);
    const uv = box.attributes["uv"];
    if (!(uv instanceof BufferAttribute)) return box;
    const p = new Vector2();
    for (let i = 0; i < uv.count; i++) {
      const index = Math.floor(i / FACE_VERTICES);
      const face = index === TOP_FACE ? faces.top : faces.side;
      const [u, v] = FACE_AXES[index] ?? [0, 1];
      const span = face.size - INSET * 2;
      p.fromBufferAttribute(uv, i);
      uv.setXY(
        i,
        face.u + INSET + p.x * Math.min(dims[u] ?? 1, 1) * span,
        face.v + INSET + p.y * Math.min(dims[v] ?? 1, 1) * span,
      );
    }
    uv.needsUpdate = true;
    return box;
  }, [width, height, depth, faces]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <primitive object={geometry} attach="geometry" />;
};
