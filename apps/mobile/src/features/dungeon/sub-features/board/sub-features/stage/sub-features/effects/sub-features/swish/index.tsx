import type { FC } from "react";
import { type Params as Props, useService } from "./service";

/**
 * 空振りの剣の軌跡。プレイヤーの前で白い弧を振った向きへ振り抜き、すぐに薄れて消える。
 * 当たったときの数字・点滅とは別の見た目にして、空を切ったことが分かるようにする
 */
export const Swish: FC<Props> = ({ swing, pitch, floor }) => {
  const { group, position, trails, ring, layer, blending, side, handleArc } =
    useService({ swing, pitch, floor });

  return (
    <group ref={group} position={position} rotation-x={-pitch}>
      {trails.map((trail, i) => (
        <mesh key={trail.lag} ref={handleArc(i)} renderOrder={layer}>
          <ringGeometry args={ring} />
          <meshBasicMaterial
            color="#eaf6ff"
            transparent
            opacity={0}
            depthTest={false}
            depthWrite={false}
            blending={blending}
            side={side}
          />
        </mesh>
      ))}
    </group>
  );
};
