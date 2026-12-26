import { parseTiled, type Stage, type TiledMap } from "@kaidan/dochu-core";
import road1 from "../../../../../assets/stages/road-1.json";

/** 同梱の Tiled のマップ（scripts/stage.mjs が最初の形を作り、Tiled で直せる）を面として読む */
export const getStageData = (): Stage => parseTiled(road1 as TiledMap);
