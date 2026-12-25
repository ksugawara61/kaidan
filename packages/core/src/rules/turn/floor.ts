import { ENEMY_STATS, enemyKindsAt } from "../../domain/enemy/enemies.ts";
import { samePos } from "../../domain/grid/grid.ts";
import type { Rng } from "../../domain/rng/rng.ts";
import type {
  Actor,
  Enemy,
  EnemyKind,
  FloorMap,
  Pos,
} from "../../domain/state/types.ts";
import {
  DEFAULT_MAPGEN,
  generateFloor,
  type Room,
  roomCenter,
} from "../../systems/map/mapgen.ts";

export type BuiltFloor = {
  readonly map: FloorMap;
  readonly player: Actor;
  readonly enemies: Enemy[];
  readonly nextId: number;
};

const createEnemy = (id: number, kind: EnemyKind, pos: Pos): Enemy => {
  const stats = ENEMY_STATS[kind];
  return {
    id,
    kind,
    pos,
    hp: stats.hp,
    maxHp: stats.hp,
    atk: stats.atk,
    def: stats.def,
  };
};

/** 部屋の中のランダムなマスに敵を置く。階段・部屋の中心・ほかの敵とは重ねない */
const spawnInRoom = (
  rng: Rng,
  room: Room,
  depth: number,
  occupied: readonly Pos[],
): { pos: Pos; kind: EnemyKind }[] => {
  const kinds = enemyKindsAt(depth);
  const count = rng.int(0, depth >= 3 ? 2 : 1);
  const spawned: { pos: Pos; kind: EnemyKind }[] = [];
  for (let i = 0; i < count; i++) {
    const pos = {
      x: rng.int(room.x, room.x + room.w - 1),
      y: rng.int(room.y, room.y + room.h - 1),
    };
    const kind = rng.pick(kinds);
    const taken = [...occupied, ...spawned.map((s) => s.pos), roomCenter(room)];
    if (!taken.some((p) => samePos(p, pos))) spawned.push({ pos, kind });
  }
  return spawned;
};

/** 深さ depth のフロアを作り、プレイヤーを開始地点に置く。開始の部屋には敵を置かない */
export const buildFloor = (
  rng: Rng,
  depth: number,
  player: Omit<Actor, "pos">,
  firstId: number,
): BuiltFloor => {
  const floor = generateFloor(rng, DEFAULT_MAPGEN);
  const enemies: Enemy[] = [];
  let nextId = firstId;
  for (const room of floor.rooms.slice(1)) {
    const occupied = [floor.stairs, ...enemies.map((e) => e.pos)];
    for (const { pos, kind } of spawnInRoom(rng, room, depth, occupied)) {
      enemies.push(createEnemy(nextId++, kind, pos));
    }
  }
  return {
    map: floor.map,
    player: { ...player, pos: floor.start },
    enemies,
    nextId,
  };
};
