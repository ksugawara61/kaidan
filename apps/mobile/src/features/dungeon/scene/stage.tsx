import { useLoader } from "@react-three/fiber";
import type { FC } from "react";
import { TextureLoader } from "three";
import { Actor } from "./actor";
import { CameraRig } from "./camera-rig";
import { Damage } from "./damage";
import type { EffectsView } from "./effects";
import { Fallen } from "./fallen";
import { FloorItem } from "./floor-item";
import { Projectile } from "./projectile";
import { Terrain } from "./terrain";
import type { SceneView } from "./transform";

type Props = {
  view: SceneView;
  effects: EffectsView;
  textures: {
    sprites: string;
    digits: string;
    stone: string;
    stoneNormal: string;
  };
};

/** 画像を読み込み、マス・キャラクター・演出・光とカメラを並べる */
export const Stage: FC<Props> = ({ view, effects, textures }) => {
  const [sprites, digits] = useLoader(TextureLoader, [
    textures.sprites,
    textures.digits,
  ]);
  if (!sprites || !digits) return null;
  return (
    <>
      <ambientLight color="#7a80b0" intensity={0.7} />
      <hemisphereLight args={["#8c96d8", "#1a1420", 0.5]} />
      <CameraRig focus={view.focus} camera={view.camera} effects={effects} />
      <Terrain view={view} textures={textures} />
      {view.items.map((i) => (
        <FloorItem
          key={i.key}
          item={i}
          sprites={sprites}
          pitch={view.camera.pitch}
          floor={view.floor}
        />
      ))}
      {view.actors.map((a) => (
        <Actor
          key={a.key}
          actor={a}
          effects={effects}
          sprites={sprites}
          pitch={view.camera.pitch}
          floor={view.floor}
        />
      ))}
      {effects.fallen.map((f) => (
        <Fallen
          key={`${effects.nonce}:${f.key}`}
          fallen={f}
          sprites={sprites}
          pitch={view.camera.pitch}
          floor={view.floor}
        />
      ))}
      {effects.projectiles.map((p) => (
        <Projectile
          key={`${effects.nonce}:${p.key}`}
          projectile={p}
          sprites={sprites}
          pitch={view.camera.pitch}
          floor={view.floor}
        />
      ))}
      {effects.hits.map((h) => (
        <Damage
          key={`${effects.nonce}:${h.key}`}
          hit={h}
          digits={digits}
          pitch={view.camera.pitch}
        />
      ))}
    </>
  );
};
