import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group, Texture } from "three";
import type { SpriteUvView } from "@/shared/features/sprite/transform";

export type Params = {
  /** 被弾したマスと、出す数字（1 桁ずつの絵と中央からの横のずれ）。player ならプレイヤーが被弾した */
  hit: {
    x: number;
    y: number;
    player: boolean;
    digits: { key: string; uv: SpriteUvView; x: number }[];
  };
  /** 数字の画像（0〜9 が横に並ぶ） */
  digits: Texture;
  pitch: number;
};

/** 数字が出ている長さ（秒） */
const DURATION = 0.8;
/** 1 桁の大きさ（マス） */
const DIGIT = 0.45;

/** 数字を跳ねるように出し、昇りながら消す */
export const useService = ({ hit }: Params) => {
  const group = useRef<Group>(null);
  const born = useRef<number | undefined>(undefined);
  useFrame((state) => {
    born.current ??= state.clock.elapsedTime;
    const t = (state.clock.elapsedTime - born.current) / DURATION;
    const g = group.current;
    if (!g) return;
    if (t < 1) state.invalidate();
    const pop = t < 0.15 ? 1 + (1 - t / 0.15) * 0.6 : 1;
    const fade = t > 0.75 ? Math.max(0.001, (1 - t) / 0.25) : 1;
    g.position.y =
      1 + Math.min(t, 1) * 0.5 + Math.sin(Math.min(t * 4, 1) * Math.PI) * 0.2;
    g.scale.setScalar(pop * fade);
  });

  return {
    group,
    size: DIGIT,
    gap: DIGIT * 0.75,
    color: hit.player ? "#ff6a5c" : "#fff2a8",
  };
};
