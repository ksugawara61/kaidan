import type { FC } from "react";
import { TileBox } from "@/shared/features/tile-box";
import { type Params as Props, useService } from "./service";

/**
 * 同じ形のマスを 1 回の描画で並べる（InstancedMesh）。マスごとに位置・向き・色だけを変える。
 * 箱の形と、上面・側面に貼る質感の画像の範囲は TileBox
 */
export const TileLayer: FC<Props> = (props) => {
  const { mesh } = useService(props);

  return (
    <instancedMesh
      ref={mesh}
      args={[undefined, undefined, props.capacity]}
      castShadow={props.castShadow}
      receiveShadow
      frustumCulled={false}
    >
      <TileBox size={[1, props.height, 1]} faces={props.faces} />
      <meshStandardMaterial
        map={props.maps.color}
        normalMap={props.maps.normal}
        roughness={0.9}
      />
    </instancedMesh>
  );
};
