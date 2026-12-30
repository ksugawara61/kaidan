import type { GameState, LastStep } from "@kaidan/core";
import { useLoader } from "@react-three/fiber";
import { TextureLoader } from "three";
import { transformStage } from "./transform";

export type Params = {
  state: GameState;
  /** 演出を組み立てるための最後の 1 手（その手・1 手前の状態・起きたこと） */
  last: LastStep | undefined;
  /**
   * 画像の URI。プレイヤーと敵とボスの絵（待機・歩き・攻撃のコマ）、床に置く物の絵、ダメージの数字（0〜9 が横に並ぶ）、
   * 壁と床の石の質感（色と凹凸）、店の風呂敷の絵
   */
  textures: {
    hero: string;
    enemies: string;
    bosses: string;
    items: string;
    digits: string;
    stone: string;
    stoneNormal: string;
    furoshiki: string;
  };
};

/** 画像を読み込み、状態を 3D に並べる形と演出にする。画像がそろうまで sheets は undefined */
export const useService = ({ state, last, textures }: Params) => {
  const [hero, enemies, bosses, items, digits] = useLoader(TextureLoader, [
    textures.hero,
    textures.enemies,
    textures.bosses,
    textures.items,
    textures.digits,
  ]);
  const { scene, effects } = transformStage(state, last);

  return {
    sheets:
      hero && enemies && bosses && items && digits
        ? { hero, enemies, bosses, items, digits }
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
