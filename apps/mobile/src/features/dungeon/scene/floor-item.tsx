import type { FC } from "react";
import type { Texture } from "three";
import { Sprite } from "./sprite";
import type { SceneView } from "./transform";

type Props = {
  item: SceneView["items"][number];
  sprites: Texture;
  /** カメラの見下ろす角度。板をこの角度だけ後ろに倒してカメラに向ける */
  pitch: number;
  /** 床の上面の高さ */
  floor: number;
};

/** 壁より手前に重ねる描き順。キャラクター（2〜）より先に描く。奥の道具ほど先 */
const LAYER = 1;

/** 床に落ちている道具。キャラクターより小さな板を立てる */
export const FloorItem: FC<Props> = ({ item, sprites, pitch, floor }) => (
  <group position={[item.x, floor, item.y]} rotation-x={-pitch}>
    <Sprite
      texture={sprites}
      uv={item.uv}
      size={0.6}
      layer={LAYER + item.y * 0.001}
    />
  </group>
);
