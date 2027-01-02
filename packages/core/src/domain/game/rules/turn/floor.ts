import { FAVORED_WEIGHT, favoredEnemies } from "#game/shared/dungeon/index.ts";
import type { Dungeon } from "#game/shared/dungeon/types.ts";
import { ITEMS_PER_FLOOR } from "#game/shared/item/index.ts";
import { HOUSE_ITEMS } from "#game/sub-domains/floor/rules/index.ts";
import type { Enemy } from "#game/sub-domains/floor/sub-domains/enemy/types.ts";
import { SHOP } from "#game/sub-domains/floor/sub-domains/shop/index.ts";
import {
  pocketGold,
  scatterGold,
  stockShop,
} from "#game/sub-domains/floor/sub-domains/shop/rules/stock.ts";
import type { Shop } from "#game/sub-domains/floor/sub-domains/shop/types.ts";
import type { Trap } from "#game/sub-domains/floor/sub-domains/trap/types.ts";
import type {
  Actor,
  FloorItem,
  FloorMap,
  GoldPile,
  MaterialPile,
  Pos,
  RoomRect,
} from "#game/types.ts";
import type { Rng } from "#shared/rng/index.ts";
import { roomAt } from "#systems/fov/vision.ts";
import {
  DEFAULT_MAPGEN,
  type GeneratedFloor,
  generateFloor,
  type Room,
} from "#systems/map/mapgen.ts";
import { scatterMaterials } from "../gather/index.ts";
import { scatterItems, scatterTraps } from "./scatter.ts";
import { type Favored, populate } from "./spawn.ts";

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
  options: { depth: number; firstId: number; favored: Favored },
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
 * ダンジョン dungeon の深さ depth のフロアを作り、プレイヤーを開始地点に置く。開始の部屋には敵を置かない。
 * 道具はどの部屋にも落ちていて、店が開いていることもある。ダンジョンの出やすい敵が多めに出る
 */
export const buildFloor = (
  rng: Rng,
  depth: number,
  player: Omit<Actor, "pos">,
  at: { firstId: number; dungeon: Dungeon },
): BuiltFloor => {
  const { firstId } = at;
  const favored = { kinds: favoredEnemies(at.dungeon), weight: FAVORED_WEIGHT };
  const startState = rng.state();
  const floor = generateFloor(rng, DEFAULT_MAPGEN);
  const { openRooms, house, shop, ...contents } = furnish(rng, floor, {
    depth,
    firstId,
    favored,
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
