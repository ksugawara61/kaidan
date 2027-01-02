import { isWalkable } from "#game/shared/grid/index.ts";
import {
  distanceTo,
  occupies,
} from "#game/sub-domains/floor/sub-domains/enemy/footprint.ts";
import type { Enemy } from "#game/sub-domains/floor/sub-domains/enemy/types.ts";
import type { GameState, Pos } from "#game/types.ts";

/** 氷柱落としが届く、ボスからのマス数 */
export const ICICLE_RANGE = 6;

/**
 * 氷柱が落ちるマス。プレイヤーのマスから縦横斜め 2 マス以内のうち、プレイヤーのマスと同じ色の市松模様の床
 * （縦横の隣は落ちず、斜めの隣は落ちる）。ボスから遠ければ届かない
 */
export const icicleCells = (state: GameState, boss: Enemy): Pos[] => {
  const t = state.hero.player.pos;
  if (distanceTo(boss, t) > ICICLE_RANGE) return [];
  const cells: Pos[] = [];
  for (let y = t.y - 2; y <= t.y + 2; y++)
    for (let x = t.x - 2; x <= t.x + 2; x++) {
      const p = { x, y };
      const lit = (x + y - t.x - t.y) % 2 === 0;
      if (lit && isWalkable(state.floor.map, p) && !occupies(boss, p))
        cells.push(p);
    }
  return cells;
};
