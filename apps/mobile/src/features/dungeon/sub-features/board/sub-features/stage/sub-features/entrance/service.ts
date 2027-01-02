import type { Pos } from "@kaidan/core";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { useReducedMotion } from "react-native-reanimated";
import { transformEntranceShot } from "./transform";

export type Params = {
  /** ボスの位置（2 × 2 の真ん中） */
  boss: Pos;
  /** いつもの視点の注視点（プレイヤーの位置） */
  focus: Pos;
  /** いつもの視点の見下ろす角度（ラジアン）と注視点からの距離（マス） */
  camera: { pitch: number; distance: number };
  /** ボスが吠え始めた・吠え終えた（Actor が吠えたコマにする） */
  onRoar: (roaring: boolean) => void;
};

/**
 * 登場シーンのあいだ、カメラ（CameraRig が置いたいつもの視点）を上書きして、低い視点からボスへ進め、吠えると揺らし、
 * いつもの視点へ戻す。CameraRig より後に置き、同じフレームで後から動かす。外れたら CameraRig の視点に戻す
 */
export const useService = ({ boss, focus, camera, onRoar }: Params) => {
  const still = useReducedMotion();
  const view = useThree((s) => s.camera);
  const clock = useThree((s) => s.clock);
  const invalidate = useThree((s) => s.invalidate);
  // 始めた時刻（描かないあいだは clock が止まるので、今の時刻に進めてから数える）と、吠えているか
  const cut = useRef({ at: clock.getElapsedTime(), roaring: false });
  const roar = useRef(onRoar);
  useEffect(() => {
    roar.current = onRoar;
  });
  useEffect(
    () => () => {
      roar.current(false);
      invalidate();
    },
    [invalidate],
  );
  useFrame((state) => {
    const c = cut.current;
    const now = state.clock.elapsedTime;
    const shot = transformEntranceShot(boss, { t: now - c.at, still });
    const k = shot.blend;
    const x = focus.x + (shot.look.x - focus.x) * k;
    const y = shot.look.y * k;
    const z = focus.y + (shot.look.z - focus.y) * k;
    const pitch = camera.pitch + (shot.pitch - camera.pitch) * k;
    const d = camera.distance + (shot.distance - camera.distance) * k;
    const [sx, sy] = [
      Math.sin(now * 90) * shot.shake,
      Math.cos(now * 70) * shot.shake,
    ];
    view.position.set(
      x + sx,
      y + Math.sin(pitch) * d + sy,
      z + Math.cos(pitch) * d,
    );
    view.lookAt(x + sx, y, z);
    if (shot.roar !== c.roaring) {
      c.roaring = shot.roar;
      roar.current(shot.roar);
    }
    if (!shot.done) state.invalidate();
  });
};
