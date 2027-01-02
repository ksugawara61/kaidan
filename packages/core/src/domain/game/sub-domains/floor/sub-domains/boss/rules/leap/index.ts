import {
  add,
  ALL_DIRS,
  canStep,
  DIRS,
  isWalkable,
  samePos,
} from "#game/shared/grid/index.ts";
import {
  cellsAt,
  distanceTo,
  enemyAt,
  occupies,
} from "#game/sub-domains/floor/sub-domains/enemy/footprint.ts";
import type { Enemy } from "#game/sub-domains/floor/sub-domains/enemy/types.ts";
import type { GameState, Pos } from "#game/types.ts";

/** 飛びかかりが届く、ボスからのマス数 */
export const POUNCE_RANGE = 5;

/** 飛びかかりが来るマス。ボスから POUNCE_RANGE マス以内にいるプレイヤーの周り 3 × 3 の床（ボスのマスを除く） */
export const pounceCells = (state: GameState, boss: Enemy): Pos[] => {
  const target = state.hero.player.pos;
  if (distanceTo(boss, target) > POUNCE_RANGE) return [];
  const cells: Pos[] = [];
  for (let y = target.y - 1; y <= target.y + 1; y++)
    for (let x = target.x - 1; x <= target.x + 1; x++) {
      const p = { x, y };
      if (isWalkable(state.floor.map, p) && !occupies(boss, p)) cells.push(p);
    }
  return cells;
};

/** 2 × 2 の左上が pos のとき、target を覆うなら 0、target の隣に付くなら 1、どちらでもなければ 2 */
const landingRank = (pos: Pos, target: Pos): number => {
  const gap = Math.max(
    Math.max(pos.x - target.x, target.x - (pos.x + 1), 0),
    Math.max(pos.y - target.y, target.y - (pos.y + 1), 0),
  );
  return Math.min(gap, 2);
};

/**
 * 飛びかかりの着地の位置（2 × 2 の左上）。床に収まり、プレイヤーとほかの敵に重ならない所のうち、
 * target を覆う所、なければ target の隣に付く所で、今のボスにいちばん近い所。どこにも降りられなければ今の位置のまま
 */
export const pounceLanding = (
  state: GameState,
  boss: Enemy,
  target: Pos,
): Pos => {
  const others = state.floor.enemies.filter((e) => e.id !== boss.id);
  const fits = (pos: Pos): boolean =>
    cellsAt(boss, pos).every(
      (c) =>
        isWalkable(state.floor.map, c) &&
        !samePos(c, state.hero.player.pos) &&
        !enemyAt(others, c),
    );
  const far = (p: Pos) =>
    landingRank(p, target) * 100 +
    Math.abs(p.x - boss.pos.x) +
    Math.abs(p.y - boss.pos.y);
  const spots = [-2, -1, 0, 1]
    .flatMap((dy) =>
      [-2, -1, 0, 1].map((dx) => ({ x: target.x + dx, y: target.y + dy })),
    )
    .filter((p) => landingRank(p, target) < 2 && fits(p));
  return (
    spots.reduce<Pos | undefined>(
      (best, p) => (!best || far(p) < far(best) ? p : best),
      undefined,
    ) ?? boss.pos
  );
};

/** from から 1 歩で行けるマス。ボスとほかの敵のマスは通れず、壁の角はまたげない（ふつうに歩くときと同じ） */
const stepsFrom = (state: GameState, from: Pos): Pos[] =>
  ALL_DIRS.filter((dir) => canStep(state.floor.map, from, DIRS[dir]))
    .map((dir) => add(from, DIRS[dir]))
    .filter((to) => !enemyAt(state.floor.enemies, to));

/** プレイヤーが steps 歩のうちに cells の外へ出られるか */
export const canEscape = (
  state: GameState,
  cells: readonly Pos[],
  steps: number,
): boolean => {
  const inside = (p: Pos) => cells.some((c) => samePos(c, p));
  const seen: Pos[] = [state.hero.player.pos];
  let frontier = seen;
  for (let n = 0; n < steps && frontier.length > 0; n++) {
    const next = frontier
      .flatMap((from) => stepsFrom(state, from))
      .filter((to, i, all) => all.findIndex((p) => samePos(p, to)) === i)
      .filter((to) => !seen.some((s) => samePos(s, to)));
    if (next.some((to) => !inside(to))) return true;
    seen.push(...next);
    frontier = next;
  }
  return false;
};

/** 飛びかかって target へ着地したあとの盤面と、着地したボス */
export const leapTo = (
  state: GameState,
  boss: Enemy,
  target: Pos | undefined,
): { state: GameState; boss: Enemy } => {
  const landed = {
    ...boss,
    pos: target ? pounceLanding(state, boss, target) : boss.pos,
  };
  const enemies = state.floor.enemies.map((e) =>
    e.id === boss.id ? landed : e,
  );
  return {
    state: { ...state, floor: { ...state.floor, enemies } },
    boss: landed,
  };
};
