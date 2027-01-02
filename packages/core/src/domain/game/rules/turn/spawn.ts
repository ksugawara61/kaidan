import { samePos } from "#game/shared/grid/index.ts";
import { houseSpawns, planHouse } from "#game/sub-domains/floor/rules/index.ts";
import {
  enemiesPerRoomAt,
  enemyKindsAt,
  enemyStatsAt,
} from "#game/sub-domains/floor/sub-domains/enemy/index.ts";
import type { Enemy } from "#game/sub-domains/floor/sub-domains/enemy/types.ts";
import type { EnemyKind, Pos } from "#game/types.ts";
import type { Rng } from "#shared/rng/index.ts";
import {
  type GeneratedFloor,
  type Room,
  roomCenter,
} from "#systems/map/mapgen.ts";

/** 眠った状態で出る敵の眠りの長さ（実質、起こされるまで） */
const DORMANT_TURNS = 9999;

/** 眠らせる（モンスターハウスの敵は部屋に入るまで眠っている） */
const asleep = (enemy: Enemy): Enemy => ({
  ...enemy,
  conditions: { ...enemy.conditions, sleep: DORMANT_TURNS },
});

/** 深い階ほど強い敵を作る */
const createEnemy = (
  id: number,
  spawn: { kind: EnemyKind; pos: Pos },
  depth: number,
): Enemy => {
  const { kind, pos } = spawn;
  const stats = enemyStatsAt(kind, depth);
  return {
    id,
    kind,
    pos,
    hp: stats.hp,
    maxHp: stats.hp,
    atk: stats.atk,
    def: stats.def,
    energy: 0,
    // 眠り蜘蛛は眠った状態で出る（隣に来ると起きる）
    ...(stats.ability === "dormant"
      ? { conditions: { sleep: DORMANT_TURNS } }
      : {}),
  };
};

/** 道中で出やすい敵と、その出やすさ（ダンジョンごと。domain/dungeon の favored） */
export type Favored = Parameters<typeof enemyKindsAt>[1];

/** 部屋の中のランダムなマスに敵を置く。深い階ほど数が増える。階段・部屋の中心・ほかの敵とは重ねない */
const spawnInRoom = (
  rng: Rng,
  room: Room,
  at: { depth: number; favored: Favored },
  occupied: readonly Pos[],
): { pos: Pos; kind: EnemyKind }[] => {
  const { depth } = at;
  const kinds = enemyKindsAt(depth, at.favored);
  const count = rng.int(0, enemiesPerRoomAt(depth));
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

/** 部屋ごとに敵を置き、モンスターハウスを作るならその部屋に眠った敵を詰める */
export const populate = (
  rng: Rng,
  floor: GeneratedFloor,
  options: { depth: number; firstId: number; favored: Favored },
): { enemies: Enemy[]; nextId: number; house?: number } => {
  const { depth, favored } = options;
  const enemies: Enemy[] = [];
  let nextId = options.firstId;
  for (const room of floor.rooms.slice(1)) {
    const occupied = [floor.stairs, ...enemies.map((e) => e.pos)];
    for (const spawn of spawnInRoom(rng, room, { depth, favored }, occupied)) {
      enemies.push(createEnemy(nextId++, spawn, depth));
    }
  }
  const house = planHouse(rng, floor.rooms, depth);
  const houseRoom = house === undefined ? undefined : floor.rooms[house];
  if (!houseRoom) return { enemies, nextId };
  const taken = [floor.stairs, ...enemies.map((e) => e.pos)];
  for (const spawn of houseSpawns(rng, houseRoom, { depth, taken, favored }))
    enemies.push(asleep(createEnemy(nextId++, spawn, depth)));
  return { enemies, nextId, house };
};
