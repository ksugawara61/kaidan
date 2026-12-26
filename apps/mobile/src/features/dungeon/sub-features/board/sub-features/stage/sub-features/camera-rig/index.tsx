import type { FC } from "react";
import { type Params as Props, useService } from "./service";

/**
 * プレイヤーを追うカメラと、それに付いて回る光。月明かりのような青い平行光が壁の影を落とし、
 * プレイヤーの足元には松明の光を置く。プレイヤーが被弾すると画面を揺らす
 */
export const CameraRig: FC<Props> = (props) => {
  const { moon, torch } = useService(props);

  return (
    <>
      <directionalLight
        ref={moon}
        castShadow
        color="#aab8ff"
        intensity={1.2}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-args={[-9, 9, 9, -9, 0.5, 30]}
        shadow-bias={-0.0005}
      />
      <pointLight
        ref={torch}
        color="#ffb060"
        intensity={7}
        distance={7}
        decay={1.6}
      />
    </>
  );
};
