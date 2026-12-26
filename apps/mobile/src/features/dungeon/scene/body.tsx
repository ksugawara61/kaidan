import { useFrame } from "@react-three/fiber";
import { type FC, type RefObject, useRef } from "react";
import type { Group, Texture } from "three";
import { Figure } from "./figure";
import { Sprite } from "./sprite";
import type { SceneView, UvView } from "./transform";

/** Actor が毎フレーム書き込む動き（Figure の motion に加え、被弾した時刻） */
type Motion = {
  walked: number;
  remaining: number;
  lunge: number;
  flashAt: number;
};

type Props = {
  actor: SceneView["actors"][number];
  /** 絵の並んだ画像。actor.frames があればそのコマを、なければ actor.uv の 1 枚を描く */
  sheets: Record<UvView["sheet"], Texture>;
  motion: RefObject<Motion>;
  /** カメラの見下ろす角度。板をこの角度だけ後ろに倒してカメラに向ける */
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
 * キャラクターの体。マスを進むあいだ跳ね、被弾すると点滅する。
 * 歩き・攻撃のコマがあれば Figure で、なければ 1 枚の絵（Sprite）で描く
 */
export const Body: FC<Props> = ({ actor, sheets, motion, pitch }) => {
  const body = useRef<Group>(null);
  useFrame((state) => {
    const m = motion.current;
    if (!body.current) return;
    const hop = actor.frames ? HOP.walking : HOP.still;
    const flashing = state.clock.elapsedTime - m.flashAt < FLASH;
    body.current.position.y = Math.sin(m.remaining * Math.PI) * hop;
    body.current.visible =
      !flashing || Math.floor(state.clock.elapsedTime * 30) % 2 === 0;
  });
  const layer = LAYER + actor.y * 0.001;
  return (
    <group ref={body}>
      <group rotation-x={-pitch}>
        {actor.frames ? (
          <Figure
            texture={sheets[actor.frames.sheet]}
            frames={actor.frames}
            motion={motion}
            size={SIZE.figure}
            color={actor.tint}
            layer={layer}
          />
        ) : (
          <Sprite
            texture={sheets[actor.uv.sheet]}
            uv={actor.uv}
            size={SIZE.sprite}
            color={actor.tint}
            layer={layer}
          />
        )}
      </group>
    </group>
  );
};
