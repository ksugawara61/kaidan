import {
  ALL_DIRS,
  add,
  canStep,
  DIRS,
  index,
  inBounds,
  samePos,
} from "../../domain/game/shared/grid/index.ts";
import type { FloorMap, Pos } from "../../domain/game/types.ts";

/** 縦横を先に試すので、同じ長さの経路なら縦横の 1 歩を選ぶ */
const STEPS = ALL_DIRS.map((d) => DIRS[d]);

type Search = {
  readonly map: FloorMap;
  readonly to: Pos;
  readonly blocked: (p: Pos) => boolean;
  readonly maxSteps: number;
};

/** current の隣のマスを探索済みにする。to に届いたら true、届かなければ次に広げるマスを返す */
const expand = (
  search: Search,
  cameFrom: Map<number, number>,
  current: Pos,
): true | Pos[] => {
  const { map, to, blocked } = search;
  const next: Pos[] = [];
  for (const d of STEPS) {
    const n = add(current, d);
    const key = index(map, n);
    const goal = samePos(n, to);
    const open =
      inBounds(map, n) && canStep(map, current, d) && !cameFrom.has(key);
    if (!open || (!goal && blocked(n))) continue;
    cameFrom.set(key, index(map, current));
    if (goal) return true;
    next.push(n);
  }
  return next;
};

/** 幅優先探索で to に届いたら、マスの添字 → 1 つ前のマスの添字 の表を返す */
const searchFrom = (
  search: Search,
  from: Pos,
): Map<number, number> | undefined => {
  const cameFrom = new Map<number, number>([[index(search.map, from), -1]]);
  let frontier: Pos[] = [from];
  for (let depth = 0; depth < search.maxSteps && frontier.length > 0; depth++) {
    const next: Pos[] = [];
    for (const current of frontier) {
      const found = expand(search, cameFrom, current);
      if (found === true) return cameFrom;
      next.push(...found);
    }
    frontier = next;
  }
  return undefined;
};

/** ゴールから 1 つ前をたどり、出発点の次のマスを返す */
const firstStep = (
  map: FloorMap,
  cameFrom: Map<number, number>,
  from: Pos,
  to: Pos,
): Pos => {
  const startKey = index(map, from);
  let key = index(map, to);
  for (
    let prev = cameFrom.get(key);
    prev !== undefined && prev !== startKey;
    prev = cameFrom.get(key)
  ) {
    key = prev;
  }
  return { x: key % map.width, y: Math.floor(key / map.width) };
};

/**
 * 8 方向（角はまたがない）の幅優先探索で from から to への最短経路の「最初の 1 歩」を返す。
 * blocked のマスは通れない（ほかの敵など）。ただし to 自体は blocked でも到達先として扱う。
 * 届かない、または maxSteps より遠いときは undefined。
 */
export const nextStepToward = (
  map: FloorMap,
  from: Pos,
  to: Pos,
  blocked: (p: Pos) => boolean,
  maxSteps = 30,
): Pos | undefined => {
  if (samePos(from, to)) return undefined;
  const cameFrom = searchFrom({ map, to, blocked, maxSteps }, from);
  return cameFrom ? firstStep(map, cameFrom, from, to) : undefined;
};
