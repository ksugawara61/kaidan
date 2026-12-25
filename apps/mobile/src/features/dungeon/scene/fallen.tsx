import { useFrame } from "@react-three/fiber";
import { type FC, useRef } from "react";
import type { Group, Texture } from "three";
import { Sprite } from "./sprite";
import type { EffectsView } from "./transform";

type Props = {
  fallen: EffectsView["fallen"][number];
  sprites: Texture;
  pitch: number;
  floor: number;
};

/** 倒れて消えるまでの長さ（秒） */
const DURATION = 0.45;

/** 倒した敵の板。横に倒れながら縮んで消える */
export const Fallen: FC<Props> = ({ fallen, sprites, pitch, floor }) => {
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
  return (
    <group position={[fallen.x, floor, fallen.y]} rotation-x={-pitch}>
      <group ref={group}>
        <Sprite texture={sprites} uv={fallen.uv} size={0.9} />
      </group>
    </group>
  );
};
