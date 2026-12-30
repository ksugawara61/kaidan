import type { FC } from "react";
import { type Params as Props, useService } from "./service";

/** 店の風呂敷。売り物を並べる 3 × 3 マスに、唐草の布を床の上へ敷く */
export const Mat: FC<Props> = (props) => {
  const { map, mat, height, color } = useService(props);

  if (!mat) return null;

  return (
    <mesh
      position={[mat.x, height, mat.y]}
      rotation-x={-Math.PI / 2}
      receiveShadow
    >
      <planeGeometry args={[mat.size, mat.size]} />
      <meshStandardMaterial map={map} color={color} roughness={1} />
    </mesh>
  );
};
