import { useFrame } from "@react-three/fiber";
import type { FC } from "react";

/** 盤面の高さは three.js の描画の大きさから読むので、何も受け取らない */
type Props = Record<string, never>;

/**
 * 縦の画角（度）がこの値のとき、高さ BASE_HEIGHT px の盤面でちょうどよいマスの大きさになる
 * （ボタンを盤面の下に並べていたときの iPhone の盤面の高さ）
 */
const BASE_FOV = 32;
const BASE_HEIGHT = 590;
/** 画角の上限（度）。大きな画面で広げすぎて、奥がゆがまないようにする */
const MAX_FOV = 50;

/**
 * カメラの画角を盤面の高さに合わせる。ボタンを盤面に重ねて盤面が縦に伸びても、
 * マスの見かけの大きさ（1 マスの px）が変わらないように画角を広げる。高さが変わったときだけ投影を作り直す
 */
export const Lens: FC<Props> = () => {
  useFrame((state) => {
    const { camera, size } = state;
    if (!("fov" in camera)) return;
    const fov = Math.min(
      MAX_FOV,
      (360 / Math.PI) *
        Math.atan(
          (Math.tan((BASE_FOV * Math.PI) / 360) * size.height) / BASE_HEIGHT,
        ),
    );
    if (Math.abs(camera.fov - fov) < 0.01) return;
    camera.fov = fov;
    camera.updateProjectionMatrix();
    state.invalidate();
  });
  return null;
};
