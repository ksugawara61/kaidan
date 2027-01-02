import {
  type Action,
  enemyAt,
  type Dir,
  type GameState,
  type Pos,
  tileAt,
  tileIndex,
} from "@kaidan/core";

/** 8 方向の 1 歩。縦横を先に試す */
export const STEPS: readonly { dir: Dir; x: number; y: number }[] = [
  { dir: "up", x: 0, y: -1 },
  { dir: "down", x: 0, y: 1 },
  { dir: "left", x: -1, y: 0 },
  { dir: "right", x: 1, y: 0 },
  { dir: "up-left", x: -1, y: -1 },
  { dir: "up-right", x: 1, y: -1 },
  { dir: "down-left", x: -1, y: 1 },
  { dir: "down-right", x: 1, y: 1 },
];

/** 歩くことしか知らない探索の上限（マス） */
const MAX_SEARCH = 4000;

export const walkable = (state: GameState, p: Pos): boolean =>
  tileAt(state.floor.map, p) !== "wall";

/** p から step へ動けるか。斜めは縦横の隣が壁なら角をまたげない（core と同じ決まり） */
export const canStep = (state: GameState, p: Pos, d: Pos): boolean =>
  walkable(state, { x: p.x + d.x, y: p.y + d.y }) &&
  (d.x === 0 ||
    d.y === 0 ||
    (walkable(state, { x: p.x + d.x, y: p.y }) &&
      walkable(state, { x: p.x, y: p.y + d.y })));

export const occupied = (state: GameState, p: Pos): boolean =>
  enemyAt(state.floor.enemies, p) !== undefined;

/** 怒っていない店主のいるマス（話しかけるだけで道はあかない） */
const calmKeeperAt = (state: GameState, p: Pos): boolean =>
  !!state.floor.shop &&
  !state.floor.shop.angry &&
  enemyAt(state.floor.enemies, p)?.id === state.floor.shop.keeper;

/**
 * 探索済みで、p から角をまたがずに 1 歩で行けるマス（怒っていない店主のマスと、blocked のマスは除く）と、その向き
 */
const neighbors = (
  state: GameState,
  p: Pos,
  blocked: (p: Pos) => boolean = () => false,
) =>
  STEPS.flatMap((s) => {
    const n = { x: p.x + s.x, y: p.y + s.y };
    const ok =
      state.floor.explored[tileIndex(state.floor.map, n)] === true &&
      canStep(state, p, s) &&
      !calmKeeperAt(state, n) &&
      !blocked(n);
    return ok ? [{ pos: n, dir: s.dir }] : [];
  });

type Step = { readonly pos: Pos; readonly dir: Dir };

/** 幅優先探索の 1 段を広げる。goal に着いたら最初の 1 歩の向きを、着かなければ次の段を返す */
const expandLevel = (
  state: GameState,
  frontier: readonly Step[],
  seen: Set<number>,
  search: { goal: (p: Pos) => boolean; blocked?: (p: Pos) => boolean },
): Dir | Step[] => {
  const { goal, blocked } = search;
  const next: Step[] = [];
  for (const { pos, dir } of frontier) {
    const key = tileIndex(state.floor.map, pos);
    if (seen.has(key)) continue;
    seen.add(key);
    if (goal(pos)) return dir;
    for (const n of neighbors(state, pos, blocked))
      next.push({ pos: n.pos, dir });
  }
  return next;
};

/**
 * プレイヤーから、探索済みのマスだけを通って goal を満たすマスへの最短経路の 1 歩目の向き。
 * 敵のいるマスも通れるとみなす（そこへ向かうと殴って道をあける）。blocked のマスは通らない。見つからなければ undefined
 */
export const firstStepTo = (
  state: GameState,
  goal: (p: Pos) => boolean,
  blocked?: (p: Pos) => boolean,
): Dir | undefined => {
  const seen = new Set([tileIndex(state.floor.map, state.hero.player.pos)]);
  let frontier: Step[] = neighbors(state, state.hero.player.pos, blocked);
  while (frontier.length > 0 && seen.size < MAX_SEARCH) {
    const expanded = expandLevel(state, frontier, seen, { goal, blocked });
    if (typeof expanded === "string") return expanded;
    frontier = expanded;
  }
  return undefined;
};

/** 向きがあれば、その向きへ歩く行動 */
export const move = (dir: Dir | undefined): Action | undefined =>
  dir && { type: "move", dir };
