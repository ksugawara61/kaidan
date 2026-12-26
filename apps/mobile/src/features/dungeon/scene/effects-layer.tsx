import type { FC } from "react";
import type { Texture } from "three";
import { Damage } from "./damage";
import type { EffectsView } from "./effects";
import { Fallen } from "./fallen";
import { Projectile } from "./projectile";
import { Swish } from "./swish";
import type { UvView } from "./transform";

type Props = {
  effects: EffectsView;
  /** 絵の並んだ画像（プレイヤー・敵・床の物・数字）。UV の sheet で引く */
  sheets: Record<UvView["sheet"], Texture>;
  /** カメラの見下ろす角度と、床の上面の高さ */
  pitch: number;
  floor: number;
};

/**
 * 1 手ごとの演出。倒れて消える敵・飛ぶ物・空振りの軌跡・ダメージの数字を並べる。
 * key に nonce（ターン）を含め、手が変わるたびに作り直して最初から再生する
 */
export const Effects: FC<Props> = ({ effects, sheets, pitch, floor }) => {
  const place = { pitch, floor };
  const { nonce } = effects;
  return (
    <>
      {effects.fallen.map((f) => (
        <Fallen
          key={`${nonce}:${f.key}`}
          fallen={f}
          sheets={sheets}
          {...place}
        />
      ))}
      {effects.projectiles.map((p) => (
        <Projectile
          key={`${nonce}:${p.key}`}
          projectile={p}
          sheets={sheets}
          {...place}
        />
      ))}
      {effects.swing && (
        <Swish key={`${nonce}:swing`} swing={effects.swing} {...place} />
      )}
      {effects.hits.map((h) => (
        <Damage
          key={`${nonce}:${h.key}`}
          hit={h}
          digits={sheets.digits}
          pitch={pitch}
        />
      ))}
    </>
  );
};
