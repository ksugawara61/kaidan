import type { Pos } from "@kaidan/core";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type { DirectionalLight, PointLight } from "three";

export type Params = {
  /** カメラが追うマス（プレイヤーの位置） */
  focus: Pos;
  /** カメラの見下ろす角度（ラジアン）と注視点からの距離（マス） */
  camera: { pitch: number; distance: number };
  /** この手の演出。プレイヤーが被弾したら shake で揺らす */
  effects: { shake: boolean };
};

/** カメラが追いつく速さ。キャラクターより少し遅らせて、動きに余韻を残す */
const FOLLOW = 6;
/** これより離れたら（階を降りたときなど）補間せずに飛ぶ */
const SNAP = 4;
/** 被弾したときの揺れの長さ（秒）と強さ（マス） */
const SHAKE = { duration: 0.3, strength: 0.14 };

/**
 * プレイヤーを追うカメラと、それに付いて回る光を毎フレーム動かす。プレイヤーが被弾すると画面を揺らす。
 * 返す ref は月明かり（moon）と松明（torch）の光に付ける
 */
export const useService = ({ focus, camera, effects }: Params) => {
  const view = useThree((s) => s.camera);
  const clock = useThree((s) => s.clock);
  const invalidate = useThree((s) => s.invalidate);
  const moon = useRef<DirectionalLight>(null);
  const torch = useRef<PointLight>(null);
  const rig = useRef({ x: focus.x, z: focus.y, shakeAt: -9 });
  useEffect(() => {
    // 止まっているあいだは clock が進まないので、今の時刻に進めてから揺らし始める
    if (effects.shake) rig.current.shakeAt = clock.getElapsedTime();
    invalidate();
  }, [effects, clock, invalidate]);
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
    const { pitch, distance: d } = camera;
    view.position.set(
      r.x + sx,
      Math.sin(pitch) * d + sy,
      r.z + Math.cos(pitch) * d,
    );
    view.lookAt(r.x + sx, 0, r.z);
    moon.current?.position.set(r.x - 5, 9, r.z + 2);
    moon.current?.target.position.set(r.x, 0, r.z);
    moon.current?.target.updateMatrixWorld();
    torch.current?.position.set(r.x, 1.3, r.z + 0.3);
    if (amp > 0 || Math.hypot(focus.x - r.x, focus.y - r.z) > 0.001)
      state.invalidate();
  });

  return { moon, torch };
};
