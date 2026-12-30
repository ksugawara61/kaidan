import type { GameState } from "@kaidan/core";

/** 風呂敷を敷く所。x・y は中心のマス、size は一辺（マス）、lit は今見えているマスがあるか */
export type MatView = { x: number; y: number; size: number; lit: boolean };

/**
 * 店の風呂敷を、敷く所と明るさにする。店がない・まだどのマスも見ていないときは undefined。
 * 風呂敷のマスが 1 つでも見えていれば明るくする（部屋の端だけ見えているときに半分だけ暗くならないように）
 */
export const transformMat = (
  game: Pick<GameState, "shop" | "map" | "visible" | "explored">,
): MatView | undefined => {
  const mat = game.shop?.mat;
  if (!mat) return undefined;
  // map.tiles・visible・explored と同じ並び（y * width + x）の添字
  const cells = Array.from(
    { length: mat.w * mat.h },
    (_cell, i) =>
      (mat.y + Math.floor(i / mat.w)) * game.map.width + mat.x + (i % mat.w),
  );
  if (!cells.some((i) => game.explored[i])) return undefined;
  return {
    x: mat.x + (mat.w - 1) / 2,
    y: mat.y + (mat.h - 1) / 2,
    size: mat.w,
    lit: cells.some((i) => game.visible[i]),
  };
};
