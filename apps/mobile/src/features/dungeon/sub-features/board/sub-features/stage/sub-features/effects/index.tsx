import type { FC } from "react";
import { type Params as Props, useService } from "./service";
import { Damage } from "./sub-features/damage";
import { Fallen } from "./sub-features/fallen";
import { Projectile } from "./sub-features/projectile";
import { Swish } from "./sub-features/swish";

/**
 * 1 手ごとの演出。倒れて消える敵・飛ぶ物・空振りの軌跡・ダメージの数字を並べる。
 * key に nonce（ターン）を含め、手が変わるたびに作り直して最初から再生する
 */
export const Effects: FC<Props> = ({ effects, sheets, pitch, floor }) => {
  const { nonce, place } = useService({ effects, sheets, pitch, floor });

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
