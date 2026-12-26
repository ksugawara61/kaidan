import type { FC } from "react";
import { TileBox } from "@/shared/features/tile-box";
import { type Params as Props, useService } from "./service";

/**
 * 下り階段。床に四角い穴を開け、石の縁で囲み、奥から手前へ段を下ろす。
 * いちばん下の底は下の階の明かりのようにほのかに光り、遠くからでも見つけられる
 */
export const Stairs: FC<Props> = (props) => {
  const { colors, rims, steps, bottom, leak } = useService(props);

  return (
    <group position={[props.tile.x, 0, props.tile.y]}>
      {rims.map((r) => (
        <mesh key={r.key} position={r.position} receiveShadow castShadow>
          <TileBox size={r.size} faces={props.faces.wall} />
          <meshStandardMaterial
            map={props.maps.color}
            normalMap={props.maps.normal}
            color={colors.rim}
            roughness={0.95}
          />
        </mesh>
      ))}
      {steps.map((s) => (
        <mesh key={s.key} position={s.position} receiveShadow>
          <TileBox size={s.size} faces={props.faces.stair} />
          <meshStandardMaterial
            map={props.maps.color}
            normalMap={props.maps.normal}
            color={s.color}
            roughness={0.9}
          />
        </mesh>
      ))}
      <mesh position={bottom.position} rotation-x={-Math.PI / 2}>
        <planeGeometry args={bottom.args} />
        <meshBasicMaterial color={colors.glow} />
      </mesh>
      {/* 下の階から漏れる明かり。穴の上にうっすら重ねる */}
      <mesh position={leak.position}>
        <boxGeometry args={leak.args} />
        <meshBasicMaterial
          color={colors.glow}
          transparent
          opacity={leak.opacity}
          blending={leak.blending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
};
