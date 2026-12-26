import type { FC } from "react";
import { type Params as Props, useService } from "./service";
import { Body } from "./sub-features/body";
import { Footing } from "./sub-features/footing";

/**
 * 敵やプレイヤーの板。マスの位置へ補間しながら跳ねて進み、攻撃では相手のほうへ踏み込み、被弾すると点滅する。
 * 足元には丸い影を落とし、プレイヤーなら向きの印を置く
 */
export const Actor: FC<Props> = (props) => {
  const { group, motion } = useService(props);

  return (
    <group ref={group} position={[props.actor.x, props.floor, props.actor.y]}>
      <Footing facing={props.actor.facing} />
      <Body
        actor={props.actor}
        sheets={props.sheets}
        motion={motion}
        pitch={props.pitch}
      />
    </group>
  );
};
