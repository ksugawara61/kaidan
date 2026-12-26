import type { GameState } from "@kaidan/core";
import { transformMinimap } from "./transform";

/** 盤面に重ねるミニマップは、今の状態から探索済みのマス・印を拾う */
export type Params = { state: GameState };

/** 状態を、ミニマップに描く床のまとまりと印にする */
export const useService = ({ state }: Params) => transformMinimap(state);
