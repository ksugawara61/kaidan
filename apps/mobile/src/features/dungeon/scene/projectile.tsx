import { useFrame } from "@react-three/fiber";
import { type FC, useRef } from "react";
import type { Group, Texture } from "three";
import type { ProjectileView } from "./projectiles";
import { Sprite } from "./sprite";
import type { UvView } from "./transform";

/** 絵の並んだ画像（プレイヤー・敵・床の物）。UV の sheet で引く */
type Sheets = Record<UvView["sheet"], Texture>;

type Props = {
  projectile: ProjectileView;
  sheets: Sheets;
  pitch: number;
  floor: number;
};

/** 1 マス飛ぶのにかかる長さ（秒）。遠くても 0.4 秒で着く */
const SECONDS_PER_TILE = 0.08;
const MAX_DURATION = 0.45;
/** 壁より手前に重ねる描き順。キャラクター（2〜）より後に描く */
const LAYER = 5;
/** 飛ぶ高さ（床から） */
const HEIGHT = 0.35;

/** 矢・投げた物・杖の魔法が、投げた所から届いた所まで飛んで消える */
export const Projectile: FC<Props> = ({ projectile, sheets, pitch, floor }) => {
  const group = useRef<Group>(null);
  const born = useRef<number | undefined>(undefined);
  const { from, to, uv, angle } = projectile;
  const tiles = Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y));
  const duration = Math.min(MAX_DURATION, tiles * SECONDS_PER_TILE) || 0.1;
  useFrame((state) => {
    born.current ??= state.clock.elapsedTime;
    const t = Math.min(1, (state.clock.elapsedTime - born.current) / duration);
    const g = group.current;
    if (!g) return;
    if (t < 1) state.invalidate();
    g.position.set(
      from.x + (to.x - from.x) * t,
      floor + HEIGHT,
      from.y + (to.y - from.y) * t,
    );
    g.visible = t < 1;
  });
  return (
    <group ref={group} position={[from.x, floor + HEIGHT, from.y]}>
      {uv ? (
        <group rotation-x={-pitch}>
          <group rotation-z={angle}>
            <group position-y={-0.25}>
              <Sprite
                texture={sheets[uv.sheet]}
                uv={uv}
                size={0.7}
                layer={LAYER}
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
