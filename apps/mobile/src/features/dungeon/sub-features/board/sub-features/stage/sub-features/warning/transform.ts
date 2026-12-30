import type { GameState } from "@kaidan/core";

/**
 * ボスの大技が来る床。cells はマス（x・y）、soon は次のボスの手番で放つ（まだ溜めているなら false で、薄く出す）
 */
export type WarningView = { cells: { x: number; y: number }[]; soon: boolean };

/** ボスが予告している大技の床を、赤く塗るマスにする。予告がなければ undefined */
export const transformWarning = (
  game: Pick<GameState, "boss">,
): WarningView | undefined => {
  const telegraph = game.boss?.telegraph;
  if (!telegraph) return undefined;
  return {
    cells: telegraph.cells.map(({ x, y }) => ({ x, y })),
    soon: telegraph.wait <= 1,
  };
};
