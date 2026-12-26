import type { FC } from "react";
import { type Params as Props, useService } from "./service";

/** カメラの画角を盤面の高さに合わせる。描く物はない */
export const Lens: FC<Props> = () => {
  useService();

  return null;
};
