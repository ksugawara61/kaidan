import type { FC } from "react";
import { type Params as Props, useService } from "./service";
import { Actor } from "./sub-features/actor";
import { CameraRig } from "./sub-features/camera-rig";
import { Effects } from "./sub-features/effects";
import { FloorItem } from "./sub-features/floor-item";
import { Terrain } from "./sub-features/terrain";

/** 画像を読み込み、マス・キャラクター・演出・光とカメラを並べる */
export const Stage: FC<Props> = (props) => {
  const { sheets, scene, effects, state, textures, place } = useService(props);

  if (!sheets) return null;

  return (
    <>
      <ambientLight color="#7a80b0" intensity={0.7} />
      <hemisphereLight args={["#8c96d8", "#1a1420", 0.5]} />
      <CameraRig focus={scene.focus} camera={scene.camera} effects={effects} />
      <Terrain state={state} floor={scene.floor} textures={textures} />
      {scene.items.map((i) => (
        <FloorItem key={i.key} item={i} sheets={sheets} {...place} />
      ))}
      {scene.actors.map((a) => (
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
