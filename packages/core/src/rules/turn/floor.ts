import { samePos } from "../../domain/game/shared/grid/index.ts";
import {
  createItem,
  ITEMS_PER_FLOOR,
  pickItemKind,
} from "../../domain/game/shared/item/index.ts";
import type { Enemy } from "../../domain/game/sub-domains/floor/sub-domains/enemy/types.ts";
import { SHOP } from "../../domain/game/sub-domains/floor/sub-domains/shop/index.ts";
import type { Shop } from "../../domain/game/sub-domains/floor/sub-domains/shop/types.ts";
import {
  trapKindsAt,
  trapsPerFloorAt,
} from "../../domain/game/sub-domains/floor/sub-domains/trap/index.ts";
import type { Trap } from "../../domain/game/sub-domains/floor/sub-domains/trap/types.ts";
import type {
  Actor,
  FloorItem,
  FloorMap,
  GoldPile,
  MaterialPile,
  Pos,
  RoomRect,
} from "../../domain/game/types.ts";
import type { Rng } from "../../domain/shared/rng/index.ts";
import { roomAt } from "../../systems/fov/vision.ts";
import {
  DEFAULT_MAPGEN,
  type GeneratedFloor,
  generateFloor,
  type Room,
} from "../../systems/map/mapgen.ts";
import { scatterMaterials } from "../gather/index.ts";
import { HOUSE_ITEMS } from "../room/index.ts";
import { pocketGold, scatterGold, stockShop } from "../shop/stock.ts";
import { populate } from "./spawn.ts";

export type BuiltFloor = {
  readonly map: FloorMap;
  readonly player: Actor;
  readonly enemies: Enemy[];
  readonly items: FloorItem[];
  readonly traps: Trap[];
  readonly rooms: readonly RoomRect[];
  readonly monsterHouse?: number;
  readonly goldPiles: GoldPile[];
  readonly materialPiles: MaterialPile[];
  readonly shop?: Shop;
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
  options: {
    depth: number;
    stairs: Pos;
    firstId: number;
    count?: number;
    taken?: readonly Pos[];
  },
): FloorItem[] => {
  const items: FloorItem[] = [];
  const count =
    options.count ?? rng.int(ITEMS_PER_FLOOR.min, ITEMS_PER_FLOOR.max);
  for (let i = 0; i < count; i++) {
    const pos = randomCell(rng, rooms);
    const taken = [
      options.stairs,
      ...(options.taken ?? []),
      ...items.map((f) => f.pos),
    ];
    if (taken.some((p) => samePos(p, pos))) continue;
    const kind = pickItemKind(rng, options.depth);
    items.push({ pos, item: createItem(rng, options.firstId + i, kind) });
  }
  return items;
};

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

/** 道具を置く。モンスターハウスには道具も多めに落ちている */
const placeItems = (
  rng: Rng,
  floor: GeneratedFloor,
  options: { depth: number; firstId: number; houseRoom?: Room },
): FloorItem[] => {
  const { depth, houseRoom } = options;
  const items = scatterItems(rng, houseRoom ? [houseRoom] : [], {
    depth,
    stairs: floor.stairs,
    firstId: options.firstId,
    count: houseRoom ? HOUSE_ITEMS : 0,
  });
  items.push(
    ...scatterItems(rng, floor.rooms, {
      depth,
      stairs: floor.stairs,
      firstId: options.firstId + items.length,
      taken: items.map((f) => f.pos),
    }),
  );
  return items;
};

type Contents = {
  readonly enemies: Enemy[];
  readonly items: FloorItem[];
  readonly house?: number;
  readonly shop?: Shop;
  /** 店でない部屋（罠・お金を置く） */
  readonly openRooms: Room[];
  readonly nextId: number;
};

/** 敵・道具・店を置く。店の部屋には敵と落とし物を置かない */
const furnish = (
  rng: Rng,
  floor: GeneratedFloor,
  options: { depth: number; firstId: number },
): Contents => {
  const { depth } = options;
  const { enemies, nextId, house } = populate(rng, floor, options);
  const houseRoom = house === undefined ? undefined : floor.rooms[house];
  const items = placeItems(rng, floor, {
    depth,
    firstId: nextId,
    ...(houseRoom ? { houseRoom } : {}),
  });
  const firstShopId = nextId + ITEMS_PER_FLOOR.max + HOUSE_ITEMS;
  const stock = stockShop(rng, floor, {
    depth,
    firstId: firstShopId,
    ...(house === undefined ? {} : { avoid: house }),
  });
  const shopRoom = stock.shop && floor.rooms[stock.shop.room];
  const outside = (p: Pos): boolean => !shopRoom || !roomAt([shopRoom], p);
  const wanderers = enemies.filter((e) => outside(e.pos));
  return {
    enemies: [
      ...pocketGold(rng, wanderers, depth),
      ...(stock.keeper ? [stock.keeper] : []),
    ],
    items: [...items.filter((f) => outside(f.pos)), ...stock.items],
    ...(house === undefined ? {} : { house }),
    ...(stock.shop ? { shop: stock.shop } : {}),
    openRooms: floor.rooms.filter((r) => r !== shopRoom),
    nextId: firstShopId + SHOP.maxItems + 1,
  };
};

/**
 * 深さ depth のフロアを作り、プレイヤーを開始地点に置く。開始の部屋には敵を置かない。
 * 道具はどの部屋にも落ちていて、店が開いていることもある
 */
export const buildFloor = (
  rng: Rng,
  depth: number,
  player: Omit<Actor, "pos">,
  firstId: number,
): BuiltFloor => {
  const startState = rng.state();
  const floor = generateFloor(rng, DEFAULT_MAPGEN);
  const { openRooms, house, shop, ...contents } = furnish(rng, floor, {
    depth,
    firstId,
  });
  const taken = [
    floor.stairs,
    floor.start,
    ...contents.items.map((f) => f.pos),
  ];
  const traps = scatterTraps(rng, openRooms, { depth, taken });
  const goldPiles = scatterGold(rng, openRooms, { depth, taken });
  return {
    map: floor.map,
    player: { ...player, pos: floor.start },
    ...contents,
    traps,
    rooms: floor.rooms,
    goldPiles,
    materialPiles: scatterMaterials(startState, openRooms, [
      ...taken,
      ...traps.map((t) => t.pos),
      ...goldPiles.map((p) => p.pos),
    ]),
    ...(house === undefined ? {} : { monsterHouse: house }),
    ...(shop ? { shop } : {}),
  };
};
