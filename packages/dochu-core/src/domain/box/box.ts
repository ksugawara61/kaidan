import type { Box } from "../state/types.ts";

/** 2 つの箱が重なっているか（辺が触れるだけなら重ならない） */
export const overlaps = (a: Box, b: Box): boolean =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** 箱の中心の x */
export const centerX = (box: Box): number => box.x + box.w / 2;
