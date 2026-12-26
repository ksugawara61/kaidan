import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group, Texture } from "three";
import type { SpriteUvView } from "@/shared/features/sprite/transform";

export type Params = {
  /** 倒した敵のマスと絵 */
  fallen: { x: number; y: number; uv: SpriteUvView };
  /** 絵の並んだ画像（プレイヤー・敵・床の物）。UV の sheet で引く */
  sheets: Record<SpriteUvView["sheet"], Texture>;
  pitch: number;
  floor: number;
};

/** 壁より手前に重ねる描き順。キャラクター（2〜）より後に描く */
const LAYER = 5;
/** 倒れて消えるまでの長さ（秒） */
const DURATION = 0.45;

/** 横に倒しながら縮めて消す */
export const useService = ({ fallen }: Params) => {
  const group = useRef<Group>(null);
  const born = useRef<number | undefined>(undefined);
  useFrame((state) => {
    born.current ??= state.clock.elapsedTime;
    const t = Math.min(1, (state.clock.elapsedTime - born.current) / DURATION);
    const g = group.current;
    if (!g) return;
    if (t < 1) state.invalidate();
    g.rotation.z = t * 1.2;
    g.scale.setScalar(Math.max(0.001, 1 - t));
  });

  return {
    group,
    size: fallen.uv.sheet === "enemies" ? 1.2 : 0.9,
    layer: LAYER,
  };
};
