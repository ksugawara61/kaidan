import type { FC } from "react";

type Props = {
  /** プレイヤーの向きの角度（ラジアン、右が 0 で奥へ向くほど増える）。敵は持たない */
  facing: number | undefined;
};

/** 向きの印。足元から向いている方向へ少し出した所に置く三角 */
const MARK = { distance: 0.56, radius: 0.16, color: "#f2cf63" } as const;

/** キャラクターの足元。丸い影を落とし、向きがあれば三角の頂点でその方向を指す */
export const Footing: FC<Props> = ({ facing }) => (
  <>
    <mesh rotation-x={-Math.PI / 2} position-y={0.005}>
      <circleGeometry args={[0.3, 16]} />
      <meshBasicMaterial
        color="#000000"
        transparent
        opacity={0.45}
        depthWrite={false}
      />
    </mesh>
    {facing !== undefined && (
      <mesh
        position={[
          Math.cos(facing) * MARK.distance,
          0.01,
          -Math.sin(facing) * MARK.distance,
        ]}
        rotation={[-Math.PI / 2, 0, facing]}
      >
        <circleGeometry args={[MARK.radius, 3]} />
        <meshBasicMaterial color={MARK.color} />
      </mesh>
    )}
  </>
);
