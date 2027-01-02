import type { FC } from "react";
import { type Params as Props, useService } from "./service";

/**
 * ボス階の登場シーンのカメラ。低い位置から部屋の奥のボスへ進み、ボスが吠えると画面を揺らし、いつもの視点へ戻る。描く物はない
 */
export const Entrance: FC<Props> = (props) => {
  useService(props);

  return null;
};
