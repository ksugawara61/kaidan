import {
  enemiesPerRoomAt,
  enemyKindsAt,
  enemyStatsAt,
} from "../../domain/enemy/enemies.ts";
import { samePos } from "../../domain/grid/grid.ts";
import {
  createItem,
  ITEMS_PER_FLOOR,
  pickItemKind,
} from "../../domain/item/items.ts";
import type { Rng } from "../../domain/rng/rng.ts";
import type {
  Actor,
  Enemy,
  EnemyKind,
  FloorItem,
  FloorMap,
  Pos,
  Trap,
} from "../../domain/state/types.ts";
import { trapKindsAt, trapsPerFloorAt } from "../../domain/trap/traps.ts";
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
  readonly items: FloorItem[];
  readonly traps: Trap[];
  readonly nextId: number;
};

/** 部屋のどれかのランダムなマス */
const randomCell = (rng: Rng, rooms: readonly Room[]): Pos => {
  const room = rng.pick(rooms);
  return {
    x: rng.int(room.x, room.x + room.w - 1),
    y: rng.int(room.y, room.y + room.h - 1),
  };
};

/** 部屋のどこかに道具を置く。階段・ほかの道具とは重ねない */
const scatterItems = (
  rng: Rng,
  rooms: readonly Room[],
  options: { depth: number; stairs: Pos; firstId: number },
): FloorItem[] => {
  const items: FloorItem[] = [];
  const count = rng.int(ITEMS_PER_FLOOR.min, ITEMS_PER_FLOOR.max);
  for (let i = 0; i < count; i++) {
    const pos = randomCell(rng, rooms);
    const taken = [options.stairs, ...items.map((f) => f.pos)];
    if (taken.some((p) => samePos(p, pos))) continue;
    const kind = pickItemKind(rng, options.depth);
    items.push({ pos, item: createItem(rng, options.firstId + i, kind) });
  }
  return items;
};

/** 眠った状態で出る敵の眠りの長さ（実質、起こされるまで） */
const DORMANT_TURNS = 9999;

/** 部屋のどこかに罠を仕掛ける。階段・道具・開始地点・ほかの罠とは重ねない */
const scatterTraps = (
  rng: Rng,
  rooms: readonly Room[],
  options: { depth: number; taken: readonly Pos[] },
): Trap[] => {
  const traps: Trap[] = [];
  const kinds = trapKindsAt(options.depth);
  const count = rng.int(0, trapsPerFloorAt(options.depth));
  for (let i = 0; i < count; i++) {
    const pos = randomCell(rng, rooms);
    const taken = [...options.taken, ...traps.map((t) => t.pos)];
    if (taken.some((p) => samePos(p, pos))) continue;
    traps.push({ pos, kind: rng.pick(kinds), found: false });
  }
  return traps;
};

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

/** 部屋の中のランダムなマスに敵を置く。深い階ほど数が増える。階段・部屋の中心・ほかの敵とは重ねない */
const spawnInRoom = (
  rng: Rng,
  room: Room,
  depth: number,
  occupied: readonly Pos[],
): { pos: Pos; kind: EnemyKind }[] => {
  const kinds = enemyKindsAt(depth);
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

/** 深さ depth のフロアを作り、プレイヤーを開始地点に置く。開始の部屋には敵を置かない。道具はどの部屋にも落ちている */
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
    for (const spawn of spawnInRoom(rng, room, depth, occupied)) {
      enemies.push(createEnemy(nextId++, spawn, depth));
    }
  }
  const items = scatterItems(rng, floor.rooms, {
    depth,
    stairs: floor.stairs,
    firstId: nextId,
  });
  const traps = scatterTraps(rng, floor.rooms, {
    depth,
    taken: [floor.stairs, floor.start, ...items.map((f) => f.pos)],
  });
  return {
    map: floor.map,
    player: { ...player, pos: floor.start },
    enemies,
    items,
    traps,
    nextId: nextId + ITEMS_PER_FLOOR.max,
  };
};
