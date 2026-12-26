import type { GameState, Stage } from "@kaidan/dochu-core";
import { useImage } from "@shopify/react-native-skia";
import { transformScene } from "./transform";

/** 今の状態と面と、描く領域の大きさ（px） */
export type Params = {
  state: GameState;
  stage: Stage;
  width: number;
  height: number;
};

/** 絵を読み、状態を画面の大きさに合わせた描く物にする。絵は読み込み中は null */
export const useService = ({ state, stage, width, height }: Params) => ({
  view: transformScene(state, stage, { width, height }),
  images: {
    tiles: useImage(require("../../../../../assets/sprites/tiles.png")),
    hero: useImage(require("../../../../../assets/sprites/hero.png")),
    tanuki: useImage(require("../../../../../assets/sprites/tanuki.png")),
    items: useImage(require("../../../../../assets/sprites/items.png")),
    torii: useImage(require("../../../../../assets/sprites/torii.png")),
    far: useImage(require("../../../../../assets/sprites/bg-far.png")),
    near: useImage(require("../../../../../assets/sprites/bg-near.png")),
  },
});
