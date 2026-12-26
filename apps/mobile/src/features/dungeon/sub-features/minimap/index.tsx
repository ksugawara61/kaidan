import type { FC } from "react";
import { Minimap as MinimapPanel } from "../../components/minimap";
import { type Params as Props, useService } from "./service";

/** 盤面の右上に重ねるミニマップ。探索済みの床と、階段・道具・敵・自分の印を描く */
export const Minimap: FC<Props> = ({ state }) => {
  const s = useService({ state });

  return <MinimapPanel {...s} />;
};
