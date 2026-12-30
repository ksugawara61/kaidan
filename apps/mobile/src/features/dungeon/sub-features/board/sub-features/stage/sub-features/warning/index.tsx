import type { FC } from "react";
import { type Params as Props, useService } from "./service";

/** ボスの大技の予告。攻撃が来る床を赤く塗る（放つ直前ほど濃い） */
export const Warning: FC<Props> = (props) => {
  const { warning, height, opacity } = useService(props);

  if (!warning) return null;

  return (
    <>
      {warning.cells.map((c) => (
        <mesh
          key={`${c.x}-${c.y}`}
          position={[c.x, height, c.y]}
          rotation-x={-Math.PI / 2}
        >
          <planeGeometry args={[0.92, 0.92]} />
          <meshBasicMaterial
            color="#ff3b30"
            transparent
            opacity={opacity}
            depthWrite={false}
          />
        </mesh>
      ))}
    </>
  );
};
