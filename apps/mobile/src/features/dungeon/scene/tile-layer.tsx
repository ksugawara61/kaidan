import { type FC, useLayoutEffect, useRef } from "react";
import { Color, type InstancedMesh, Matrix4 } from "three";
import type { SceneView } from "./transform";

type Props = {
  tiles: SceneView["tiles"];
  /** 用意しておく箱の数（マップのマスの数） */
  capacity: number;
  /** 箱の高さ（マス）。下端を 0 に置く */
  height: number;
  /** 見えているマスの色と、探索済みで今は見えていないマスの色 */
  color: string;
  remembered: string;
  /** 市松にわずかに色を変える（床） */
  checker?: boolean;
  /** 自ら光る（階段） */
  glow?: boolean;
  /** 影を落とす（壁） */
  castShadow?: boolean;
};

/** 同じ形のマスを 1 回の描画で並べる（InstancedMesh）。マスごとに位置と色だけを変える */
export const TileLayer: FC<Props> = ({
  tiles,
  capacity,
  height,
  color,
  remembered,
  checker,
  glow,
  castShadow,
}) => {
  const mesh = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const matrix = new Matrix4();
    const c = new Color();
    tiles.forEach((t, i) => {
      m.setMatrixAt(i, matrix.makeTranslation(t.x, height / 2, t.y));
      c.set(t.lit ? color : remembered);
      if (checker && (t.x + t.y) % 2 === 1) c.multiplyScalar(0.88);
      m.setColorAt(i, c);
    });
    m.count = tiles.length;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [tiles, height, color, remembered, checker]);
  return (
    <instancedMesh
      ref={mesh}
      args={[undefined, undefined, capacity]}
      castShadow={castShadow}
      receiveShadow
      frustumCulled={false}
    >
      <boxGeometry args={[1, height, 1]} />
      <meshStandardMaterial
        roughness={0.92}
        emissive={glow ? color : "#000000"}
        emissiveIntensity={glow ? 0.35 : 0}
      />
    </instancedMesh>
  );
};
