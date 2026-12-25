import {
  type Action,
  type Dir,
  type GameState,
  type Pos,
  tileAt,
  tileIndex,
} from "@kaidan/core";

/** 8 方向の 1 歩。縦横を先に試す */
const STEPS: readonly { dir: Dir; x: number; y: number }[] = [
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

const walkable = (state: GameState, p: Pos): boolean =>
  tileAt(state.map, p) !== "wall";

/** p から step へ動けるか。斜めは縦横の隣が壁なら角をまたげない（core と同じ決まり） */
const canStep = (state: GameState, p: Pos, d: Pos): boolean =>
  walkable(state, { x: p.x + d.x, y: p.y + d.y }) &&
  (d.x === 0 ||
    d.y === 0 ||
    (walkable(state, { x: p.x + d.x, y: p.y }) &&
      walkable(state, { x: p.x, y: p.y + d.y })));

const occupied = (state: GameState, p: Pos): boolean =>
  state.enemies.some((e) => e.pos.x === p.x && e.pos.y === p.y);

/** 探索済みで、p から角をまたがずに 1 歩で行けるマスと、その向き */
const neighbors = (state: GameState, p: Pos) =>
  STEPS.flatMap((s) => {
    const n = { x: p.x + s.x, y: p.y + s.y };
    const ok =
      state.explored[tileIndex(state.map, n)] === true && canStep(state, p, s);
    return ok ? [{ pos: n, dir: s.dir }] : [];
  });

type Step = { readonly pos: Pos; readonly dir: Dir };

/** 幅優先探索の 1 段を広げる。goal に着いたら最初の 1 歩の向きを、着かなければ次の段を返す */
const expandLevel = (
  state: GameState,
  frontier: readonly Step[],
  seen: Set<number>,
  goal: (p: Pos) => boolean,
): Dir | Step[] => {
  const next: Step[] = [];
  for (const { pos, dir } of frontier) {
    const key = tileIndex(state.map, pos);
    if (seen.has(key)) continue;
    seen.add(key);
    if (goal(pos)) return dir;
    for (const n of neighbors(state, pos)) next.push({ pos: n.pos, dir });
  }
  return next;
};

/**
 * プレイヤーから、探索済みのマスだけを通って goal を満たすマスへの最短経路の 1 歩目の向き。
 * 敵のいるマスも通れるとみなす（そこへ向かうと殴って道をあける）。見つからなければ undefined
 */
export const firstStepTo = (
  state: GameState,
  goal: (p: Pos) => boolean,
): Dir | undefined => {
  const seen = new Set([tileIndex(state.map, state.player.pos)]);
  let frontier: Step[] = neighbors(state, state.player.pos);
  while (frontier.length > 0 && seen.size < MAX_SEARCH) {
    const expanded = expandLevel(state, frontier, seen, goal);
    if (typeof expanded === "string") return expanded;
    frontier = expanded;
  }
  return undefined;
};

/** 探索済みのマスのうち、隣にまだ見ていないマスがある床 */
const isFrontier = (state: GameState, p: Pos): boolean =>
  STEPS.some((s) => {
    const n = { x: p.x + s.x, y: p.y + s.y };
    return (
      n.x >= 0 &&
      n.y >= 0 &&
      n.x < state.map.width &&
      n.y < state.map.height &&
      !state.explored[tileIndex(state.map, n)]
    );
  });

/** 隣にいて角をまたがずに殴れる敵の向き */
const adjacentEnemy = (state: GameState): Dir | undefined => {
  const p = state.player.pos;
  return STEPS.find(
    (s) =>
      occupied(state, { x: p.x + s.x, y: p.y + s.y }) && canStep(state, p, s),
  )?.dir;
};

/**
 * 決まった考え方で 1 手を選ぶボット。隣の敵を殴り、階段が見えていれば向かって降り、
 * そうでなければまだ見ていない所へ歩く。どれもできなければその場で待つ
 */
export const chooseAction = (state: GameState): Action => {
  const enemy = adjacentEnemy(state);
  if (enemy) return { type: "move", dir: enemy };
  if (tileAt(state.map, state.player.pos) === "stairs")
    return { type: "descend" };
  const stairs = firstStepTo(state, (p) => tileAt(state.map, p) === "stairs");
  if (stairs) return { type: "move", dir: stairs };
  const explore = firstStepTo(
    state,
    (p) => walkable(state, p) && isFrontier(state, p),
  );
  return explore ? { type: "move", dir: explore } : { type: "wait" };
};
