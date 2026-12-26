import type { FC } from "react";
import { type Params as Props, useService } from "./service";

/**
 * 箱の形（親の mesh の geometry になる）。上面と側面に質感の画像の別の範囲を貼る。
 * 1 マスで絵 1 枚になるように、面の大きさの分だけ絵を切り取る
 */
export const TileBox: FC<Props> = (props) => {
  const { geometry } = useService(props);

  return <primitive object={geometry} attach="geometry" />;
};
