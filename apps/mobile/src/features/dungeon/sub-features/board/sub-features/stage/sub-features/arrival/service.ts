import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { useReducedMotion } from "react-native-reanimated";
import { Fog } from "three";

/** 新しい階に着いたことを知らせるだけなので、何も受け取らない（階が変わるたびに作り直される） */
export type Params = Record<string, never>;

/** 霧の色（盤面の背景と同じ）と、遠くを闇に沈める範囲（カメラからの距離、マス） */
const FOG = { color: "#07060c", near: 11, far: 24 };
/**
 * 着いた直後の霧。カメラから盤面までは 15 マスほどなので、手前まで闇に沈む。
 * ここから FOG まで広げて、足元から周りへ明るくしていく
 */
const DARK = { near: 0, far: 13 };
/** 闇が晴れるまでの長さ（秒） */
const DURATION = 0.7;

/**
 * 盤面の霧（遠くを闇に沈める）を置き、階に着いた直後は闇から明るくしていく。
 * 前の階の盤面から滑らせずに、暗転して新しい階を見せる。視差効果を減らす設定なら暗転しない
 */
export const useService = () => {
  const still = useReducedMotion();
  // 霧と、最初に描いたときの時刻。描かないあいだは clock が進まないので、描き始めから数える
  const fog = useRef(new Fog(FOG.color, DARK.near, DARK.far));
  const start = useRef<number>(undefined);
  useFrame((state) => {
    const f = fog.current;
    if (state.scene.fog !== f) state.scene.fog = f;
    const now = state.clock.elapsedTime;
    start.current ??= now;
    const t = still ? 1 : Math.min(1, (now - start.current) / DURATION);
    // 始めは速く、終わりはゆっくり明るくする
    const e = 1 - (1 - t) ** 3;
    f.near = DARK.near + (FOG.near - DARK.near) * e;
    f.far = DARK.far + (FOG.far - DARK.far) * e;
    if (t < 1) state.invalidate();
  });
};
