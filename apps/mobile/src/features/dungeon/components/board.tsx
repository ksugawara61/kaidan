import {
  Canvas,
  FilterMode,
  Group,
  Image,
  MipmapMode,
  Rect,
  type SkImage,
} from "@shopify/react-native-skia";
import type { FC } from "react";
import type { BoardView } from "../transform";

type Props = {
  /** transformBoard で px に並べ終えた盤面 */
  view: BoardView;
  /** キャラクターの絵が並んだ画像。読み込み中は null で、キャラクターは描かない */
  sprites: SkImage | null;
};

/** ドット絵がぼやけないよう、拡大は最近傍で行う */
const PIXEL_ART = { filter: FilterMode.Nearest, mipmap: MipmapMode.None };

/** 盤面のマスと、見えている敵・プレイヤーを Skia で描く */
export const Board: FC<Props> = ({ view, sprites }) => (
  <Canvas style={{ width: view.width, height: view.height }}>
    {view.cells.map((c) => (
      <Rect
        key={c.key}
        x={c.x + 0.5}
        y={c.y + 0.5}
        width={c.size - 1}
        height={c.size - 1}
        color={c.color}
      />
    ))}
    {view.actors.map((a) => (
      <Group key={a.key} clip={a.clip}>
        <Image image={sprites} {...a.image} fit="fill" sampling={PIXEL_ART} />
      </Group>
    ))}
  </Canvas>
);
