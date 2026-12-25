import { useFrame, useThree } from "@react-three/fiber";
import { type FC, useEffect, useRef } from "react";
import type { DirectionalLight, PointLight } from "three";
import type { EffectsView, SceneView } from "./transform";

type Props = {
  focus: SceneView["focus"];
  camera: SceneView["camera"];
  effects: EffectsView;
};

/** カメラが追いつく速さ。キャラクターより少し遅らせて、動きに余韻を残す */
const FOLLOW = 6;
/** これより離れたら（階を降りたときなど）補間せずに飛ぶ */
const SNAP = 4;
/** 被弾したときの揺れの長さ（秒）と強さ（マス） */
const SHAKE = { duration: 0.3, strength: 0.14 };

/**
 * プレイヤーを追うカメラと、それに付いて回る光。月明かりのような青い平行光が壁の影を落とし、
 * プレイヤーの足元にはゆらめく松明の光を置く。プレイヤーが被弾すると画面を揺らす
 */
export const CameraRig: FC<Props> = ({ focus, camera, effects }) => {
  const view = useThree((s) => s.camera);
  const clock = useThree((s) => s.clock);
  const moon = useRef<DirectionalLight>(null);
  const torch = useRef<PointLight>(null);
  const rig = useRef({ x: focus.x, z: focus.y, shakeAt: -9 });
  useEffect(() => {
    if (effects.shake) rig.current.shakeAt = clock.elapsedTime;
  }, [effects, clock]);
  useFrame((state, delta) => {
    const r = rig.current;
    const k =
      Math.hypot(focus.x - r.x, focus.y - r.z) > SNAP
        ? 1
        : 1 - Math.exp(-delta * FOLLOW);
    r.x += (focus.x - r.x) * k;
    r.z += (focus.y - r.z) * k;
    const now = state.clock.elapsedTime;
    const s = (now - r.shakeAt) / SHAKE.duration;
    const amp = s < 1 ? (1 - s) * SHAKE.strength : 0;
    const [sx, sy] = [Math.sin(now * 90) * amp, Math.cos(now * 70) * amp];
    const { pitch, distance } = camera;
    view.position.set(
      r.x + sx,
      Math.sin(pitch) * distance + sy,
      r.z + Math.cos(pitch) * distance,
    );
    view.lookAt(r.x + sx, 0, r.z);
    moon.current?.position.set(r.x - 5, 9, r.z + 2);
    moon.current?.target.position.set(r.x, 0, r.z);
    moon.current?.target.updateMatrixWorld();
    torch.current?.position.set(r.x, 1.3, r.z + 0.3);
    if (torch.current)
      torch.current.intensity =
        7 + Math.sin(now * 13) * 0.6 + Math.sin(now * 7.3) * 0.4;
  });
  return (
    <>
      <directionalLight
        ref={moon}
        castShadow
        color="#aab8ff"
        intensity={1.2}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={9}
        shadow-camera-bottom={-9}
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
