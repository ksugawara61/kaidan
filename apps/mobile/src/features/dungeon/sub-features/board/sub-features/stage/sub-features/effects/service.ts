import type { Texture } from "three";
import type { SpriteUvView } from "@/shared/features/sprite/transform";
import type { EffectsView } from "./transform";

export type Params = {
  effects: EffectsView;
  /** 絵の並んだ画像（プレイヤー・敵・床の物・数字）。UV の sheet で引く */
  sheets: Record<SpriteUvView["sheet"], Texture>;
  /** カメラの見下ろす角度と、床の上面の高さ */
  pitch: number;
  floor: number;
};

/** 演出を手（nonce）ごとに作り直せるよう、key の頭に付ける nonce と、板を置く角度・高さを返す */
export const useService = ({ effects, pitch, floor }: Params) => ({
  nonce: effects.nonce,
  place: { pitch, floor },
});
