import { useFrame } from "@react-three/fiber";
import { type RefObject, useRef } from "react";
import { type Group, type Texture, Vector3 } from "three";
import type { SpriteUvView } from "@/shared/features/sprite/transform";
import type { Params as FigureParams } from "./sub-features/figure/service";

/** Actor が毎フレーム書き込む動き（Figure の motion に加え、被弾した時刻） */
type Motion = {
  walked: number;
  remaining: number;
  lunge: number;
  flashAt: number;
};

export type Params = {
  /**
   * キャラクターの行（y）と絵。frames があればそのコマを、なければ uv の 1 枚を描く。
   * tint は絵に掛け合わせる色（状態異常の色）
   */
  actor: {
    y: number;
    /** 板の大きさの倍率（ボスは 2） */
    scale: number;
    uv: SpriteUvView;
    tint: string;
    frames?: FigureParams["frames"] | undefined;
  };
  /** 絵の並んだ画像。UV の sheet で引く */
  sheets: Record<SpriteUvView["sheet"], Texture>;
  motion: RefObject<Motion>;
  /** カメラの見下ろす角度。板をこの角度だけ後ろに倒してカメラに向ける（登場シーンでカメラが低くなれば、そのときの角度に合わせる） */
  pitch: number;
};

/** 1 マス進むあいだに跳ねる高さ。歩きのコマがあるキャラクターは足を運ぶので低めにする */
const HOP = { still: 0.18, walking: 0.06 };
/** 壁より手前に重ねる描き順。道具（1〜）より後に描き、奥のキャラクターほど先に描く */
const LAYER = 2;
/** 被弾したときに点滅する長さ（秒） */
const FLASH = 0.3;
/** 板の一辺（マス）。動きのある絵は 32px で描き込んでいるので少し大きく立てる */
const SIZE = { sprite: 0.9, figure: 1.2 };

/**
 * マスを進むあいだ跳ねさせ、被弾すると点滅させる。板はそのときのカメラの見下ろす角度だけ後ろに倒す
 * （いつもは pitch のまま。登場シーンでカメラが低くなると板も起こし、寝て見えないようにする）
 */
export const useService = ({ actor, motion, pitch }: Params) => {
  const body = useRef<Group>(null);
  const tilt = useRef<Group>(null);
  const look = useRef(new Vector3());
  useFrame((state) => {
    const m = motion.current;
    if (!body.current) return;
    const dir = state.camera.getWorldDirection(look.current);
    if (tilt.current) tilt.current.rotation.x = -Math.asin(-dir.y);
    const hop = actor.frames ? HOP.walking : HOP.still;
    const flashing = state.clock.elapsedTime - m.flashAt < FLASH;
    body.current.position.y = Math.sin(m.remaining * Math.PI) * hop;
    body.current.visible =
      !flashing || Math.floor(state.clock.elapsedTime * 30) % 2 === 0;
  });

  return {
    body,
    tilt,
    /** 最初に描くまでの板の傾き（その後は毎フレーム、カメラに合わせる） */
    rest: -pitch,
    layer: LAYER + actor.y * 0.001,
    size: {
      sprite: SIZE.sprite * actor.scale,
      figure: SIZE.figure * actor.scale,
    },
  };
};
