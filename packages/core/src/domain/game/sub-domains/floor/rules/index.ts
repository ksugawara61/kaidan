import { withLog } from "#game/rules/shared/index.ts";
import { samePos } from "#game/shared/grid/index.ts";
import type { EnemyKind, GameState, Pos, RoomRect } from "#game/types.ts";
import type { Rng } from "#shared/rng/index.ts";
import { roomAt } from "#systems/fov/vision.ts";
import { enemyKindsAt } from "../sub-domains/enemy/index.ts";

/** モンスターハウスが出る深さと確率（1 / HOUSE_ODDS） */
export const HOUSE_MIN_DEPTH = 3;
export const HOUSE_ODDS = 4;
/** モンスターハウスに詰める敵の数の上限 */
export const HOUSE_MAX_ENEMIES = 8;
/** モンスターハウスに足す道具の数 */
export const HOUSE_ITEMS = 3;

/** この階にモンスターハウスを作るなら、その部屋の位置（開始の部屋は選ばない） */
export const planHouse = (
  rng: Rng,
  rooms: readonly RoomRect[],
  depth: number,
): number | undefined => {
  if (depth < HOUSE_MIN_DEPTH || rooms.length < 2) return undefined;
  if (rng.int(1, HOUSE_ODDS) !== 1) return undefined;
  return rng.int(1, rooms.length - 1);
};

/** 部屋のマス目のうち、taken と重ならない所 */
const freeCells = (room: RoomRect, taken: readonly Pos[]): Pos[] => {
  const cells: Pos[] = [];
  for (let y = room.y; y < room.y + room.h; y++)
    for (let x = room.x; x < room.x + room.w; x++)
      if (!taken.some((t) => samePos(t, { x, y }))) cells.push({ x, y });
  return cells;
};

/** モンスターハウスに詰める敵の種類と位置（部屋の広さの 4 分の 1、最大 HOUSE_MAX_ENEMIES 体） */
export const houseSpawns = (
  rng: Rng,
  room: RoomRect,
  options: {
    depth: number;
    taken: readonly Pos[];
    favored?: Parameters<typeof enemyKindsAt>[1];
  },
): { kind: EnemyKind; pos: Pos }[] => {
  const cells = freeCells(room, options.taken);
  const count = Math.min(HOUSE_MAX_ENEMIES, Math.floor((room.w * room.h) / 4));
  const kinds = enemyKindsAt(options.depth, options.favored);
  const spawns: { kind: EnemyKind; pos: Pos }[] = [];
  for (let i = 0; i < count && cells.length > 0; i++) {
    const [pos] = cells.splice(rng.int(0, cells.length - 1), 1);
    if (pos) spawns.push({ kind: rng.pick(kinds), pos });
  }
  return spawns;
};

/** モンスターハウスの部屋に入ったら、中の敵が全員目を覚ます */
export const enterHouse = (state: GameState): GameState => {
  const house =
    state.floor.monsterHouse === undefined
      ? undefined
      : state.floor.rooms[state.floor.monsterHouse];
  if (!house || roomAt([house], state.hero.player.pos) === undefined)
    return state;
  const inside = (p: Pos) => roomAt([house], p) !== undefined;
  const { monsterHouse: _done, ...floor } = state.floor;
  return {
    ...state,
    floor: {
      ...floor,
      enemies: floor.enemies.map((e) => {
        if (!inside(e.pos)) return e;
        const { sleep: _woke, ...conditions } = e.conditions ?? {};
        return { ...e, conditions };
      }),
    },
    log: withLog(state.log, "モンスターハウスだ！"),
  };
};
