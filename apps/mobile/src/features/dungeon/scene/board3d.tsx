import { Canvas } from "@react-three/fiber";
import { type FC, Suspense } from "react";
import type { EffectsView } from "./effects";
import { Lens } from "./lens";
import { Stage } from "./stage";
import type { SceneView } from "./transform";

type Props = {
  /** transformScene で 3D に並べた盤面 */
  view: SceneView;
  /** transformEffects で前後の状態の差から組み立てた演出 */
  effects: EffectsView;
  /**
   * 画像の URI。キャラクターの絵が並んだ画像（Tiny Dungeon）、プレイヤーの絵（向き・待機・歩き・攻撃のコマ）、ダメージの数字（0〜9 が横に並ぶ）、
   * 壁と床の石の質感（色と凹凸）
   */
  textures: {
    sprites: string;
    hero: string;
    digits: string;
    stone: string;
    stoneNormal: string;
  };
};

/**
 * HD-2D 風の盤面（three.js）。マスを箱で並べ、キャラクターはドット絵の板をカメラに向けて立てる。
 * 画像を読み終えるまでは空の画面にする
 */
export const Board3D: FC<Props> = ({ view, effects, textures }) => (
  <Canvas
    shadows
    // 止まっているあいだは描かない（電池を使わない）。動くものは useFrame で次のフレームを頼む
    frameloop="demand"
    dpr={[1, 2]}
    camera={{ fov: 32, near: 0.1, far: 60 }}
    style={{ width: view.width, height: view.height }}
  >
    <color attach="background" args={["#07060c"]} />
    <fog attach="fog" args={["#07060c", 11, 24]} />
    <Suspense fallback={null}>
      <Stage view={view} effects={effects} textures={textures} />
      <Lens />
    </Suspense>
  </Canvas>
);
