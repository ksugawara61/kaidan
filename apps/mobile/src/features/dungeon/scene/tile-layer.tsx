import { type ComponentProps, type FC, useLayoutEffect, useRef } from "react";
import {
  Color,
  type InstancedMesh,
  Matrix4,
  Quaternion,
  type Texture,
  Vector3,
} from "three";
import { TileBox } from "./tile-box";
import type { SceneView } from "./transform";

type Props = {
  tiles: SceneView["tiles"];
  /** 用意しておく箱の数（マップのマスの数） */
  capacity: number;
  /** 箱の高さ（マス）。下端を 0 に置く */
  height: number;
  /** 見えているマスの色と、探索済みで今は見えていないマスの色。質感の画像に掛け合わせる */
  color: string;
  remembered: string;
  /** 質感の画像（色と凹凸）と、上面・側面に貼る範囲 */
  maps: { color: Texture; normal: Texture };
  faces: ComponentProps<typeof TileBox>["faces"];
  /** マスごとに turn（90° 単位）だけ回して、同じ絵の繰り返しを目立たなくする（床） */
  turn?: boolean;
  /** 影を落とす（壁） */
  castShadow?: boolean;
};

const UP = new Vector3(0, 1, 0);

/**
 * 同じ形のマスを 1 回の描画で並べる（InstancedMesh）。マスごとに位置・向き・色だけを変える。
 * 箱の形と、上面・側面に貼る質感の画像の範囲は TileBox
 */
export const TileLayer: FC<Props> = ({
  tiles,
  capacity,
  height,
  color,
  remembered,
  maps,
  faces,
  turn,
  castShadow,
}) => {
  const mesh = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const matrix = new Matrix4();
    const rotation = new Quaternion();
    const c = new Color();
    tiles.forEach((t, i) => {
      rotation.setFromAxisAngle(UP, turn ? (t.turn * Math.PI) / 2 : 0);
      const at = new Vector3(t.x, height / 2, t.y);
      m.setMatrixAt(i, matrix.compose(at, rotation, new Vector3(1, 1, 1)));
      m.setColorAt(
        i,
        c.set(t.lit ? color : remembered).multiplyScalar(t.shade),
      );
    });
    m.count = tiles.length;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [tiles, height, color, remembered, turn]);
  return (
    <instancedMesh
      ref={mesh}
      args={[undefined, undefined, capacity]}
      castShadow={castShadow}
      receiveShadow
      frustumCulled={false}
    >
      <TileBox size={[1, height, 1]} faces={faces} />
      <meshStandardMaterial
        map={maps.color}
        normalMap={maps.normal}
        roughness={0.9}
      />
    </instancedMesh>
  );
};
