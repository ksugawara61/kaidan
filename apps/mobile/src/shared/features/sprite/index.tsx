import type { FC } from "react";
import { type Params as Props, useService } from "./service";

/** ドット絵の 1 枚を板に貼る。板の下端が原点に来るように置き、拡大は最近傍で行う */
export const Sprite: FC<Props> = (props) => {
  const s = useService(props);

  return (
    <mesh position-y={s.size / 2} renderOrder={s.renderOrder}>
      <planeGeometry args={[s.size, s.size]} />
      {s.overlay ? (
        <meshBasicMaterial
          map={s.map}
          color={s.color}
          alphaTest={0.5}
          depthTest={false}
          transparent
        />
      ) : (
        <meshStandardMaterial
          map={s.map}
          color={s.color}
          alphaTest={0.5}
          depthTest={s.depthTest}
          side={s.side}
        />
      )}
    </mesh>
  );
};
