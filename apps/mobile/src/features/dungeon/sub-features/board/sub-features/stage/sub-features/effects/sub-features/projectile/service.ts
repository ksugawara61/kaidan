import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group, Texture } from "three";
import type { SpriteUvView } from "@/shared/features/sprite/transform";
import type { ProjectileView } from "./transform";

export type Params = {
  projectile: ProjectileView;
  /** 絵の並んだ画像（プレイヤー・敵・床の物）。UV の sheet で引く */
  sheets: Record<SpriteUvView["sheet"], Texture>;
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

/** 投げた所から届いた所まで飛ばし、着いたら消す */
export const useService = ({ projectile, floor }: Params) => {
  const group = useRef<Group>(null);
  const born = useRef<number | undefined>(undefined);
  const { from, to } = projectile;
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

  return {
    group,
    from,
    uv: projectile.uv,
    angle: projectile.angle,
    height: floor + HEIGHT,
    layer: LAYER,
  };
};
