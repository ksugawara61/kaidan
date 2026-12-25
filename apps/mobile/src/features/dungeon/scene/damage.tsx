import { useFrame } from "@react-three/fiber";
import { type FC, useRef } from "react";
import type { Group, Texture } from "three";
import { Sprite } from "./sprite";
import type { EffectsView } from "./transform";

type Props = {
  hit: EffectsView["hits"][number];
  digits: Texture;
  pitch: number;
};

/** 数字が出ている長さ（秒） */
const DURATION = 0.8;
/** 1 桁の大きさ（マス） */
const DIGIT = 0.45;

/** 被弾したキャラクターの頭の上に、跳ねるように出て昇りながら消えるダメージの数字 */
export const Damage: FC<Props> = ({ hit, digits, pitch }) => {
  const group = useRef<Group>(null);
  const born = useRef<number | undefined>(undefined);
  useFrame((state) => {
    born.current ??= state.clock.elapsedTime;
    const t = (state.clock.elapsedTime - born.current) / DURATION;
    const g = group.current;
    if (!g) return;
    if (t < 1) state.invalidate();
    const pop = t < 0.15 ? 1 + (1 - t / 0.15) * 0.6 : 1;
    const fade = t > 0.75 ? Math.max(0.001, (1 - t) / 0.25) : 1;
    g.position.y =
      1 + Math.min(t, 1) * 0.5 + Math.sin(Math.min(t * 4, 1) * Math.PI) * 0.2;
    g.scale.setScalar(pop * fade);
  });
  return (
    <group position={[hit.x, 1, hit.y]}>
      <group ref={group}>
        <group rotation-x={-pitch}>
          {hit.digits.map((d) => (
            <group key={d.key} position-x={d.x * DIGIT * 0.75}>
              <Sprite
                texture={digits}
                uv={d.uv}
                size={DIGIT}
                overlay
                color={hit.player ? "#ff6a5c" : "#fff2a8"}
              />
            </group>
          ))}
        </group>
      </group>
    </group>
  );
};
