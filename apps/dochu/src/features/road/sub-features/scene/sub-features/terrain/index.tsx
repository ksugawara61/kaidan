import type { FC } from "react";
import { SpriteLayer } from "../../../../components/sprite-layer";
import { type Params as Props, useService } from "./service";

/** 遠くの山 → 町並み → 飾りと地形のタイル。Skia の Canvas の中に置き、カメラでずらした Group の中で描く */
export const Terrain: FC<Props> = (props) => {
  const { view, images } = useService(props);

  return (
    <>
      <SpriteLayer image={images.far} sprites={view.far} />
      <SpriteLayer image={images.near} sprites={view.near} />
      <SpriteLayer image={images.tiles} sprites={view.tiles} />
    </>
  );
};
