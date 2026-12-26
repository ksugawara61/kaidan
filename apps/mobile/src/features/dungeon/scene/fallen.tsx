import { useFrame } from "@react-three/fiber";
import { type FC, useRef } from "react";
import type { Group, Texture } from "three";
import type { EffectsView } from "./effects";
import { Sprite } from "./sprite";
import type { UvView } from "./transform";

/** 絵の並んだ画像（プレイヤー・敵・床の物）。UV の sheet で引く */
type Sheets = Record<UvView["sheet"], Texture>;

type Props = {
  fallen: EffectsView["fallen"][number];
  sheets: Sheets;
  pitch: number;
  floor: number;
};

/** 壁より手前に重ねる描き順。キャラクター（2〜）より後に描く */
const LAYER = 5;
/** 倒れて消えるまでの長さ（秒） */
const DURATION = 0.45;

/** 倒した敵の板。横に倒れながら縮んで消える */
export const Fallen: FC<Props> = ({ fallen, sheets, pitch, floor }) => {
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
        <Sprite
          texture={sheets[fallen.uv.sheet]}
          uv={fallen.uv}
          size={fallen.uv.sheet === "enemies" ? 1.2 : 0.9}
          layer={LAYER}
        />
      </group>
    </group>
  );
};
