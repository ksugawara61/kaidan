import type { FC } from "react";
import { type Params as Props, useService } from "./service";

/**
 * 動きのあるキャラクターの板。待機は少し揺れ（視差効果を減らす設定なら揺れない）、歩くと足を運び、攻撃では剣を振りかぶって振り下ろす。
 * コマは画像のずらし（offset）を毎フレーム変えて切り替え、React は描き直さない
 */
export const Figure: FC<Props> = (props) => {
  const { map, glow, side } = useService(props);

  return (
    <mesh position-y={props.size / 2} renderOrder={props.layer}>
      <planeGeometry args={[props.size, props.size]} />
      <meshStandardMaterial
        map={map}
        color={props.color}
        // 光の届きにくい奥でも姿が沈みすぎないよう、絵の色を少しだけ自分で光らせる
        emissive={props.color}
        emissiveMap={map}
        emissiveIntensity={glow}
        alphaTest={0.5}
        depthTest={false}
        side={side}
      />
    </mesh>
  );
};
