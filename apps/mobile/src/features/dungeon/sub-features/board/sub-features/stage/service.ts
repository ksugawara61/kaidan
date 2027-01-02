import type { GameState, LastStep } from "@kaidan/core";
import { useLoader } from "@react-three/fiber";
import { useState } from "react";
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
  /** ボス階の登場シーンを流している（カメラをボスへ向け、ボスを吠えさせる） */
  intro: boolean;
  /**
   * 見せているコマの通し番号。1 手を区切りごとに分けて見せると同じターンのコマが続くので、
   * 演出はこれが変わるたびに作り直す
   */
  beat: number;
};

/** 登場シーンでボスに掛ける色。眠っていても、吠えるあいだは青くしない */
const ROAR_TINT = "#ffffff";

/** 画像を読み込み、状態を 3D に並べる形と演出にする。画像がそろうまで sheets は undefined */
export const useService = ({ state, last, textures, intro, beat }: Params) => {
  // 登場シーンでボスが吠えているか。登場シーンのカメラ（Entrance）が知らせ、ボスの板（Actor）が吠えたコマにする
  const [roar, setRoar] = useState(false);
  const [hero, enemies, bosses, items, digits] = useLoader(TextureLoader, [
    textures.hero,
    textures.enemies,
    textures.bosses,
    textures.items,
    textures.digits,
  ]);
  const { scene, effects } = transformStage(state, last);
  // ボスは 2 × 2 のマスに 2 倍の大きさで立つ。登場シーンはこのボスを映す
  const boss = intro ? scene.actors.find((a) => a.scale > 1) : undefined;

  return {
    sheets:
      hero && enemies && bosses && items && digits
        ? { hero, enemies, bosses, items, digits }
        : undefined,
    scene: {
      ...scene,
      actors: scene.actors.map((a) =>
        a === boss ? { ...a, tint: ROAR_TINT } : a,
      ),
    },
    effects: { ...effects, nonce: beat },
    /** 登場シーンのあいだだけ、ボスの位置（2 × 2 の真ん中）と、戻る先のいつもの視点 */
    intro: boss && {
      boss: { x: boss.x, y: boss.y },
      focus: scene.focus,
      camera: scene.camera,
    },
    /** 吠えているキャラクター（登場シーンのボス）の key */
    roaring: roar ? boss?.key : undefined,
    handleRoar: setRoar,
    state,
    textures,
    place: { pitch: scene.camera.pitch, floor: scene.floor },
    /** 今の階。キャラクター・カメラを階ごとに作り直す key にする */
    depth: state.depth,
  };
};
