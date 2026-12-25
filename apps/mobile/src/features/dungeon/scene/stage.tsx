import { useLoader } from "@react-three/fiber";
import type { FC } from "react";
import { TextureLoader } from "three";
import { Actor } from "./actor";
import { CameraRig } from "./camera-rig";
import { Damage } from "./damage";
import { Fallen } from "./fallen";
import { TileLayer } from "./tile-layer";
import type { EffectsView, SceneView } from "./transform";

type Props = {
  view: SceneView;
  effects: EffectsView;
  textures: { sprites: string; digits: string };
};

/** 床・壁・階段の箱の高さ。壁は手前のキャラクターを隠しすぎない高さにする */
const WALL = { height: 0.7, color: "#8d8798", remembered: "#2c2a33" };
const FLOOR = { height: 0.08, color: "#6b5f5a", remembered: "#211e22" };
const STAIRS = { height: 0.12, color: "#e0b84f", remembered: "#6b5a2a" };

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
      <TileLayer
        tiles={view.tiles.filter((t) => t.tile === "floor")}
        capacity={view.capacity}
        {...FLOOR}
        checker
      />
      <TileLayer
        tiles={view.tiles.filter((t) => t.tile === "wall")}
        capacity={view.capacity}
        {...WALL}
        castShadow
      />
      <TileLayer
        tiles={view.tiles.filter((t) => t.tile === "stairs")}
        capacity={view.capacity}
        {...STAIRS}
        glow
      />
      {view.actors.map((a) => (
        <Actor
          key={a.key}
          actor={a}
          effects={effects}
          sprites={sprites}
          pitch={view.camera.pitch}
          floor={FLOOR.height}
        />
      ))}
      {effects.fallen.map((f) => (
        <Fallen
          key={`${effects.nonce}:${f.key}`}
          fallen={f}
          sprites={sprites}
          pitch={view.camera.pitch}
          floor={FLOOR.height}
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
