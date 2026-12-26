import { useFrame, useThree } from "@react-three/fiber";
import { type RefObject, useEffect, useMemo } from "react";
import { useReducedMotion } from "react-native-reanimated";
import { DoubleSide, NearestFilter, SRGBColorSpace, type Texture } from "three";
import type { SpriteUvView } from "@/shared/features/sprite/transform";

/** Actor が毎フレーム書き込む動き。Figure はこれを見てコマを選ぶ */
type Motion = {
  /** 歩いた距離の合計（マス）。歩きのコマはこれで進める */
  walked: number;
  /** 今のマスまで残っている距離（マス） */
  remaining: number;
  /** 攻撃の踏み込みの進み具合（0〜1、1 以上なら踏み込んでいない） */
  lunge: number;
};

export type Params = {
  /** 絵の並んだ画像（frames.sheet の画像） */
  texture: Texture;
  /** どの画像の絵か（sheet）と、待機・歩き・攻撃の各コマの UV */
  frames: {
    sheet: SpriteUvView["sheet"];
    idle: SpriteUvView[];
    walk: SpriteUvView[];
    attack: SpriteUvView[];
  };
  motion: RefObject<Motion>;
  /** 板の一辺（マス） */
  size: number;
  /** 絵に掛け合わせる色（状態異常の色） */
  color: string;
  /** 壁より手前に重ねる描き順（Sprite の layer と同じ） */
  layer: number;
};

/** 待機の 1 コマの長さ（秒）。止まっているあいだも、この間隔でだけ描き直す */
const IDLE_BEAT = 0.6;
/** 1 マス歩くあいだに進む歩きのコマの数 */
const STEPS_PER_TILE = 4;
/** 攻撃で、振りかぶりから振り下ろしへ切り替える進み具合 */
const STRIKE_AT = 0.35;
/** 絵の色を自分で光らせる強さ（0 なら光を受けた分だけ見える） */
const GLOW = 0.35;
/** これより残りが短ければ止まっているとみなす（マス） */
const STILL = 0.04;

/**
 * 待機は少し揺らし（視差効果を減らす設定なら揺らさない）、歩くと足を運び、攻撃では剣を振りかぶって振り下ろす。
 * コマは画像のずらし（offset）を毎フレーム変えて切り替え、React は描き直さない
 */
export const useService = ({ texture, frames, motion }: Params) => {
  const invalidate = useThree((s) => s.invalidate);
  // 端末で「視差効果を減らす」を選んでいれば、待機の揺れを止める（決まった間隔の描き直しもしない）
  const still = useReducedMotion();
  const map = useMemo(() => {
    const t = texture.clone();
    // iOS（R3F の native 版）は読んだ絵に isDataTexture を付けて expo-gl に渡すが、clone は写さないので付け直す
    if ("isDataTexture" in texture)
      Object.assign(t, { isDataTexture: texture.isDataTexture });
    t.magFilter = NearestFilter;
    t.minFilter = NearestFilter;
    t.generateMipmaps = false;
    t.colorSpace = SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  }, [texture]);
  useEffect(() => () => map.dispose(), [map]);
  // 止まっているあいだの待機の揺れのために、決まった間隔でだけ次のフレームを頼む
  useEffect(() => {
    if (still) return undefined;
    const timer = setInterval(invalidate, IDLE_BEAT * 1000);
    return () => clearInterval(timer);
  }, [invalidate, still]);
  useFrame((state) => {
    const m = motion.current;
    const uv =
      m.lunge < 1
        ? frames.attack[m.lunge < STRIKE_AT ? 0 : 1]
        : m.remaining > STILL
          ? frames.walk[
              Math.floor(m.walked * STEPS_PER_TILE) % frames.walk.length
            ]
          : frames.idle[
              still
                ? 0
                : Math.floor(state.clock.elapsedTime / IDLE_BEAT) %
                  frames.idle.length
            ];
    if (!uv) return;
    map.offset.set(uv.offsetX, uv.offsetY);
    map.repeat.set(uv.repeatX, uv.repeatY);
  });

  return { map, glow: GLOW, side: DoubleSide };
};
