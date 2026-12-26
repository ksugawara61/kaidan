import {
  Atlas,
  FilterMode,
  MipmapMode,
  rect,
  Skia,
  type SkImage,
} from "@shopify/react-native-skia";
import type { FC } from "react";
import type { SpriteView } from "../sub-features/scene/transform";

type Props = { image: SkImage | null; sprites: SpriteView[] };

/**
 * 1 枚の絵（タイルセットやコマの並び）から切り出した絵を、まとめて 1 回で描く。
 * ドット絵がにじまないよう、拡大は最近傍で行う
 */
export const SpriteLayer: FC<Props> = ({ image, sprites }) => (
  <Atlas
    image={image}
    sampling={{ filter: FilterMode.Nearest, mipmap: MipmapMode.None }}
    sprites={sprites.map((s) => rect(s.sx, s.sy, s.sw, s.sh))}
    transforms={sprites.map((s) => Skia.RSXform(1, 0, s.x, s.y))}
  />
);
