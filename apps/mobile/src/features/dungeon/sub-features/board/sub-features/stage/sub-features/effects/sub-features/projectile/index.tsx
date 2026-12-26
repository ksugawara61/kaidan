import type { FC } from "react";
import { Sprite } from "@/shared/features/sprite";
import { type Params as Props, useService } from "./service";

/** 矢・投げた物・杖の魔法が、投げた所から届いた所まで飛んで消える */
export const Projectile: FC<Props> = ({ projectile, sheets, pitch, floor }) => {
  const { group, from, uv, angle, height, layer } = useService({
    projectile,
    sheets,
    pitch,
    floor,
  });

  return (
    <group ref={group} position={[from.x, height, from.y]}>
      {uv ? (
        <group rotation-x={-pitch}>
          <group rotation-z={angle}>
            <group position-y={-0.25}>
              <Sprite
                texture={sheets[uv.sheet]}
                uv={uv}
                size={0.7}
                layer={layer}
              />
            </group>
          </group>
        </group>
      ) : (
        <mesh>
          <sphereGeometry args={[0.14, 12, 12]} />
          <meshBasicMaterial color="#9fd8ff" />
          <pointLight color="#9fd8ff" intensity={2} distance={3} />
        </mesh>
      )}
    </group>
  );
};
