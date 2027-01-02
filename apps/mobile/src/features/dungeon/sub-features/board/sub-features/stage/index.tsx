import type { FC } from "react";
import { type Params as Props, useService } from "./service";
import { Actor } from "./sub-features/actor";
import { Arrival } from "./sub-features/arrival";
import { CameraRig } from "./sub-features/camera-rig";
import { Effects } from "./sub-features/effects";
import { FloorItem } from "./sub-features/floor-item";
import { Mat } from "./sub-features/mat";
import { Terrain } from "./sub-features/terrain";
import { Warning } from "./sub-features/warning";

/**
 * 画像を読み込み、マス・キャラクター・演出・光とカメラを並べる。ボスの大技が来る床は赤く塗る。
 * キャラクター・カメラは階ごとに作り直し、前の階の位置から滑ってこないようにする。新しい階は闇から明るくして見せる
 */
export const Stage: FC<Props> = (props) => {
  const { sheets, scene, effects, state, textures, place, depth } =
    useService(props);

  if (!sheets) return null;

  return (
    <>
      <ambientLight color="#7a80b0" intensity={0.7} />
      <hemisphereLight args={["#8c96d8", "#1a1420", 0.5]} />
      <Terrain
        state={state.floor}
        floor={scene.floor}
        dungeon={state.dungeon}
        textures={textures}
      />
      <Mat
        state={state.floor}
        floor={scene.floor}
        texture={textures.furoshiki}
      />
      <Warning state={state.floor} floor={scene.floor} />
      <group key={depth}>
        <Arrival />
        <CameraRig
          focus={scene.focus}
          camera={scene.camera}
          effects={effects}
        />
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
      </group>
    </>
  );
};
