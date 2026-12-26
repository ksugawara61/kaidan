import type { Stage } from "@kaidan/dochu-core";
import type { SkImage } from "@shopify/react-native-skia";
import { transformTerrain } from "./transform";

/** 面と、カメラの左端・画面の幅（面の px）と、背景とタイルセットの絵 */
export type Params = {
  stage: Stage;
  camera: number;
  width: number;
  images: Record<"far" | "near" | "tiles", SkImage | null>;
};

export const useService = ({ stage, camera, width, images }: Params) => ({
  view: transformTerrain(stage, { camera, width }),
  images,
});
