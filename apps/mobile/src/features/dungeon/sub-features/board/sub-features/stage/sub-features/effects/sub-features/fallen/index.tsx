import type { FC } from "react";
import { Sprite } from "@/shared/features/sprite";
import { type Params as Props, useService } from "./service";

/** 倒した敵の板。横に倒れながら縮んで消える */
export const Fallen: FC<Props> = ({ fallen, sheets, pitch, floor }) => {
  const { group, size, layer } = useService({ fallen, sheets, pitch, floor });

  return (
    <group position={[fallen.x, floor, fallen.y]} rotation-x={-pitch}>
      <group ref={group}>
        <Sprite
          texture={sheets[fallen.uv.sheet]}
          uv={fallen.uv}
          size={size}
          layer={layer}
        />
      </group>
    </group>
  );
};
