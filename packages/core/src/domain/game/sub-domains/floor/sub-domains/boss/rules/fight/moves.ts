import { add, DIRS, isWalkable, samePos } from "#game/shared/grid/index.ts";
import {
  BOSS_KITS,
  BOSS_MOVES,
} from "#game/sub-domains/floor/sub-domains/boss/index.ts";
import {
  cellsAt,
  enemyCenter,
  distanceTo,
  occupies,
} from "#game/sub-domains/floor/sub-domains/enemy/footprint.ts";
import type { Enemy } from "#game/sub-domains/floor/sub-domains/enemy/types.ts";
import type { Dir, GameState, Pos } from "#game/types.ts";
import type { BossMove } from "#shared/gear/types.ts";
import { icicleCells } from "../icicles/index.ts";
import { canEscape, pounceCells } from "../leap/index.ts";

/** 突進で進む最大のマス数 */
export const CHARGE_RANGE = 10;
/** 火の息が届く、ボスからのマス数 */
export const BREATH_RANGE = 4;
/** 火の息の扇の広さ。向きとの角度の余弦がこれ以上のマスを焼く（約 37°） */
const BREATH_SPREAD = 0.8;

/** 右から時計回りに 45° ずつの向き（マップの y は下が正） */
const AROUND: readonly Dir[] = [
  "right",
  "down-right",
  "down",
  "down-left",
  "left",
  "up-left",
  "up",
  "up-right",
];

/** ボスの真ん中からプレイヤーへの向き。straight なら縦横の 4 方向に丸める */
export const facingTo = (boss: Enemy, target: Pos, straight: boolean): Dir => {
  const c = enemyCenter(boss);
  const dx = target.x - c.x;
  const dy = target.y - c.y;
  if (straight)
    return Math.abs(dx) >= Math.abs(dy)
      ? dx >= 0
        ? "right"
        : "left"
      : dy >= 0
        ? "down"
        : "up";
  const sector = Math.round(Math.atan2(dy, dx) / (Math.PI / 4));
  return AROUND[(sector + 8) % 8] ?? "right";
};

/** ボスが pos へ動けるか（占めるマスがどれも床） */
const fitsAt = (state: GameState, boss: Enemy, pos: Pos): boolean =>
  cellsAt(boss, pos).every((c) => isWalkable(state.floor.map, c));

/**
 * 突進の道すじ。dir へ 1 マスずつ、2 × 2 のまま入れる所まで（最大 CHARGE_RANGE）進んだときの左上の位置。
 * 壁の手前で止まる
 */
export const chargePath = (state: GameState, boss: Enemy, dir: Dir): Pos[] => {
  const path: Pos[] = [];
  let pos = boss.pos;
  for (let n = 0; n < CHARGE_RANGE; n++) {
    const next = add(pos, DIRS[dir]);
    if (!fitsAt(state, boss, next)) break;
    path.push(next);
    pos = next;
  }
  return path;
};

/** 重なりを除いて並べる */
const unique = (cells: readonly Pos[]): Pos[] =>
  cells.filter((c, i) => cells.findIndex((d) => samePos(c, d)) === i);

/** 突進が通るマス（道すじで 2 × 2 が占めるマスのうち、今のボスのマスでない所） */
const chargeCells = (state: GameState, boss: Enemy, dir: Dir): Pos[] =>
  unique(
    chargePath(state, boss, dir)
      .flatMap((p) => cellsAt(boss, p))
      .filter((c) => !occupies(boss, c)),
  );

/** ボスから近い順に、ボスから range マス以内の床 */
const around = (state: GameState, boss: Enemy, range: number): Pos[] => {
  const cells: Pos[] = [];
  for (let y = boss.pos.y - range; y <= boss.pos.y + 1 + range; y++)
    for (let x = boss.pos.x - range; x <= boss.pos.x + 1 + range; x++) {
      const p = { x, y };
      const d = distanceTo(boss, p);
      if (d >= 1 && d <= range && isWalkable(state.floor.map, p)) cells.push(p);
    }
  return cells;
};

/** 火の息が焼くマス。ボスの真ん中から dir の向きに、扇形に広がる */
const breathCells = (state: GameState, boss: Enemy, dir: Dir): Pos[] => {
  const c = enemyCenter(boss);
  const d = DIRS[dir];
  const len = Math.hypot(d.x, d.y);
  return around(state, boss, BREATH_RANGE).filter((p) => {
    const v = { x: p.x - c.x, y: p.y - c.y };
    return (
      (v.x * d.x + v.y * d.y) / (Math.hypot(v.x, v.y) * len) >= BREATH_SPREAD
    );
  });
};

/**
 * 大技が届くマスと向き。突進はプレイヤーへの縦横の向き、火の息は 8 方向の向き、なぎ払いは周り 1 マス、
 * 飛びかかりはプレイヤーの周り 3 × 3（target に着地する）、氷柱落としはプレイヤーの周りの市松模様
 */
export const moveArea = (
  state: GameState,
  boss: Enemy,
  move: BossMove,
): { cells: Pos[]; dir: Dir; target?: Pos } => {
  const target = state.hero.player.pos;
  if (move === "pounce")
    return {
      cells: pounceCells(state, boss),
      dir: facingTo(boss, target, false),
      target,
    };
  if (move === "charge") {
    const dir = facingTo(boss, target, true);
    return { cells: chargeCells(state, boss, dir), dir };
  }
  if (move === "icicles")
    return {
      cells: icicleCells(state, boss),
      dir: facingTo(boss, target, false),
    };
  if (move === "breath") {
    const dir = facingTo(boss, target, false);
    return { cells: breathCells(state, boss, dir), dir };
  }
  return { cells: around(state, boss, 1), dir: facingTo(boss, target, false) };
};

/**
 * ボスの持ち技のうち、届くところにプレイヤーがいる大技（届くマスと向きつき）。
 * fair の大技は、溜めのあいだに歩いて赤い床の外へ出られるときだけ
 */
export const movesInReach = (
  state: GameState,
  boss: Enemy,
): ({ move: BossMove } & ReturnType<typeof moveArea>)[] =>
  (BOSS_KITS[boss.kind] ?? [])
    .map((move) => ({ move, ...moveArea(state, boss, move) }))
    .filter((m) => m.cells.some((c) => samePos(c, state.hero.player.pos)))
    .filter(
      (m) =>
        !BOSS_MOVES[m.move].fair ||
        canEscape(state, m.cells, BOSS_MOVES[m.move].windup),
    );
