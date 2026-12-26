import type { FC } from "react";
import type { Texture } from "three";
import { Sprite } from "@/shared/features/sprite";
import type { SpriteUvView } from "@/shared/features/sprite/transform";

type Props = {
  /** 床に置いて描く物（道具・お金・見つかった罠）のマスと絵 */
  item: { x: number; y: number; uv: SpriteUvView };
  /** 絵の並んだ画像（プレイヤー・敵・床の物）。UV の sheet で引く */
  sheets: Record<SpriteUvView["sheet"], Texture>;
  /** カメラの見下ろす角度。板をこの角度だけ後ろに倒してカメラに向ける */
  pitch: number;
  /** 床の上面の高さ */
  floor: number;
};

/** 壁より手前に重ねる描き順。キャラクター（2〜）より先に描く。奥の道具ほど先 */
const LAYER = 1;

/** 床に落ちている道具。キャラクターより小さな板を立てる */
export const FloorItem: FC<Props> = ({ item, sheets, pitch, floor }) => (
  <group position={[item.x, floor, item.y]} rotation-x={-pitch}>
    <Sprite
      texture={sheets[item.uv.sheet]}
      uv={item.uv}
      size={0.8}
      layer={LAYER + item.y * 0.001}
    />
  </group>
);
