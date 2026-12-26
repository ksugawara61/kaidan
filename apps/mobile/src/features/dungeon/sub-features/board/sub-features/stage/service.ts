import type { Action, GameState } from "@kaidan/core";
import { useLoader } from "@react-three/fiber";
import { TextureLoader } from "three";
import { transformStage } from "./transform";

export type Params = {
  state: GameState;
  /** 演出を組み立てるための 1 手前の状態とその手 */
  previous: GameState | undefined;
  action: Action | undefined;
  /**
   * 画像の URI。プレイヤーと敵の絵（待機・歩き・攻撃のコマ）、床に置く物の絵、ダメージの数字（0〜9 が横に並ぶ）、
   * 壁と床の石の質感（色と凹凸）
   */
  textures: {
    hero: string;
    enemies: string;
    items: string;
    digits: string;
    stone: string;
    stoneNormal: string;
  };
};

/** 画像を読み込み、状態を 3D に並べる形と演出にする。画像がそろうまで sheets は undefined */
export const useService = ({ state, previous, action, textures }: Params) => {
  const [hero, enemies, items, digits] = useLoader(TextureLoader, [
    textures.hero,
    textures.enemies,
    textures.items,
    textures.digits,
  ]);
  const { scene, effects } = transformStage(state, previous, action);

  return {
    sheets:
      hero && enemies && items && digits
        ? { hero, enemies, items, digits }
        : undefined,
    scene,
    effects,
    state,
    textures,
    place: { pitch: scene.camera.pitch, floor: scene.floor },
    /** 今の階。キャラクター・カメラを階ごとに作り直す key にする */
    depth: state.depth,
  };
};
