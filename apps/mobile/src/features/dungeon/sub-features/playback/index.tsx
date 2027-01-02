import type { FC } from "react";
import { type Params as Props, useService } from "./service";

/**
 * 1 手を順に見せる。画面には何も描かず、store の手を区切りごとのコマにして、時間をずらして親へ渡す。
 * 親はそのコマで盤面・HUD・ログを出すので、自分の攻撃を見せ終えてから敵の攻撃が見える
 */
export const Playback: FC<Props> = (props) => {
  useService(props);

  return null;
};
