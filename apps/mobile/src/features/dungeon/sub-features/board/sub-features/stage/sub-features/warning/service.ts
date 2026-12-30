import type { GameState } from "@kaidan/core";
import { transformWarning } from "./transform";

export type Params = {
  /** ボスの大技の予告 */
  state: Pick<GameState, "boss">;
  /** 床の上面の高さ。赤い床はそのすぐ上に敷く */
  floor: number;
};

/** 床の上に浮かせる高さ。床（と風呂敷）と同じ高さだと面がちらつく */
const LIFT = 0.008;
/** 次の手番で放つときと、まだ溜めているときの赤の濃さ */
const OPACITY = { soon: 0.55, later: 0.3 };

/** ボスの大技が来る床を決める。予告がなければ warning は undefined */
export const useService = ({ state, floor }: Params) => {
  const warning = transformWarning(state);

  return {
    warning,
    height: floor + LIFT,
    opacity: warning?.soon ? OPACITY.soon : OPACITY.later,
  };
};
