import type { FC } from "react";
import { Sprite } from "@/shared/features/sprite";
import { type Params as Props, useService } from "./service";
import { Figure } from "./sub-features/figure";

/**
 * キャラクターの体。マスを進むあいだ跳ね、被弾すると点滅する。
 * 歩き・攻撃のコマがあれば Figure で、なければ 1 枚の絵（Sprite）で描く
 */
export const Body: FC<Props> = ({ actor, sheets, motion, pitch }) => {
  const { body, tilt, rest, layer, size } = useService({
    actor,
    sheets,
    motion,
    pitch,
  });

  return (
    <group ref={body}>
      <group ref={tilt} rotation-x={rest}>
        {actor.frames ? (
          <Figure
            texture={sheets[actor.frames.sheet]}
            frames={actor.frames}
            motion={motion}
            size={size.figure}
            color={actor.tint}
            layer={layer}
          />
        ) : (
          <Sprite
            texture={sheets[actor.uv.sheet]}
            uv={actor.uv}
            size={size.sprite}
            color={actor.tint}
            layer={layer}
          />
        )}
      </group>
    </group>
  );
};
