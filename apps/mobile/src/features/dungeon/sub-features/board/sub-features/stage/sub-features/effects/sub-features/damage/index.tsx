import type { FC } from "react";
import { Sprite } from "@/shared/features/sprite";
import { type Params as Props, useService } from "./service";

/** 被弾したキャラクターの頭の上に、跳ねるように出て昇りながら消えるダメージの数字 */
export const Damage: FC<Props> = ({ hit, digits, pitch }) => {
  const { group, size, gap, color } = useService({ hit, digits, pitch });

  return (
    <group position={[hit.x, 1, hit.y]}>
      <group ref={group}>
        <group rotation-x={-pitch}>
          {hit.digits.map((d) => (
            <group key={d.key} position-x={d.x * gap}>
              <Sprite
                texture={digits}
                uv={d.uv}
                size={size}
                overlay
                color={color}
              />
            </group>
          ))}
        </group>
      </group>
    </group>
  );
};
