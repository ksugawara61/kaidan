import { useLoader } from "@react-three/fiber";
import type { FC } from "react";
import { TextureLoader } from "three";
import { Actor } from "./actor";
import { CameraRig } from "./camera-rig";
import type { EffectsView } from "./effects";
import { Effects } from "./effects-layer";
import { FloorItem } from "./floor-item";
import { Terrain } from "./terrain";
import type { SceneView } from "./transform";

type Props = {
  view: SceneView;
  effects: EffectsView;
  textures: {
    hero: string;
    enemies: string;
    items: string;
    digits: string;
    stone: string;
    stoneNormal: string;
  };
};

/** 画像を読み込み、マス・キャラクター・演出・光とカメラを並べる */
export const Stage: FC<Props> = ({ view, effects, textures }) => {
  const [hero, enemies, items, digits] = useLoader(TextureLoader, [
    textures.hero,
    textures.enemies,
    textures.items,
    textures.digits,
  ]);
  if (!hero || !enemies || !items || !digits) return null;
  const sheets = { hero, enemies, items, digits };
  const place = { pitch: view.camera.pitch, floor: view.floor };
  return (
    <>
      <ambientLight color="#7a80b0" intensity={0.7} />
      <hemisphereLight args={["#8c96d8", "#1a1420", 0.5]} />
      <CameraRig focus={view.focus} camera={view.camera} effects={effects} />
      <Terrain view={view} textures={textures} />
      {view.items.map((i) => (
        <FloorItem key={i.key} item={i} sheets={sheets} {...place} />
      ))}
      {view.actors.map((a) => (
        <Actor
          key={a.key}
          actor={a}
          effects={effects}
          sheets={sheets}
          {...place}
        />
      ))}
      <Effects effects={effects} sheets={sheets} {...place} />
    </>
  );
};
