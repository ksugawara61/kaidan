import { samePos, tileAt } from "../../domain/grid/grid.ts";
import { createItem, pickItemKind } from "../../domain/item/items.ts";
import type { Rng } from "../../domain/rng/rng.ts";
import { GOLD, priceOf, SHOP } from "../../domain/shop/shop.ts";
import type {
  Enemy,
  FloorItem,
  FloorMap,
  GoldPile,
  Pos,
  RoomRect,
  Shop,
} from "../../domain/state/types.ts";
import { roomAt } from "../../systems/fov/vision.ts";

/** 店主の強さ（深さによらない） */
const KEEPER = { hp: 80, atk: 14, def: 6 } as const;

type Layout = {
  readonly map: FloorMap;
  readonly rooms: readonly RoomRect[];
  readonly stairs: Pos;
};

/** 店を開く部屋。開始の部屋・階段のある部屋・avoid の部屋は選ばない */
const pickShopRoom = (
  rng: Rng,
  layout: Layout,
  options: { depth: number; avoid?: number },
): number | undefined => {
  if (options.depth < SHOP.minDepth || rng.int(1, SHOP.odds) !== 1)
    return undefined;
  const candidates = layout.rooms
    .map((room, i) => ({ room, i }))
    .filter(
      ({ room, i }) =>
        i !== 0 && i !== options.avoid && !roomAt([room], layout.stairs),
    );
  return candidates.length > 0 ? rng.pick(candidates).i : undefined;
};

export type Stock = {
  readonly items: FloorItem[];
  readonly keeper?: Enemy;
  readonly shop?: Shop;
  readonly nextId: number;
};

/** 部屋の外の周り 8 マスがすべて壁か（出入り口をふさがない） */
const awayFromDoors = (map: FloorMap, rect: RoomRect, p: Pos): boolean =>
  [-1, 0, 1].every((dy) =>
    [-1, 0, 1].every((dx) => {
      const n = { x: p.x + dx, y: p.y + dy };
      return roomAt([rect], n) !== undefined || tileAt(map, n) === "wall";
    }),
  );

/** 店主の立つ所。出入り口をふさがない隅を選ぶ（なければ左上） */
const keeperSpot = (map: FloorMap, rect: RoomRect): Pos => {
  const right = rect.x + rect.w - 1;
  const bottom = rect.y + rect.h - 1;
  const corners = [
    { x: rect.x, y: rect.y },
    { x: right, y: rect.y },
    { x: rect.x, y: bottom },
    { x: right, y: bottom },
  ];
  return (
    corners.find((p) => awayFromDoors(map, rect, p)) ?? {
      x: rect.x,
      y: rect.y,
    }
  );
};

/** 店主は部屋の隅に立つ */
const createKeeper = (map: FloorMap, rect: RoomRect, id: number): Enemy => ({
  id,
  kind: "shopkeeper",
  pos: keeperSpot(map, rect),
  ...KEEPER,
  maxHp: KEEPER.hp,
  energy: 0,
});

/** 売り物を並べられるマス（店主の立つ所を除く部屋の中） */
const shelfCells = (rect: RoomRect, keeperPos: Pos): Pos[] => {
  const cells: Pos[] = [];
  for (let y = rect.y; y < rect.y + rect.h; y++)
    for (let x = rect.x; x < rect.x + rect.w; x++)
      if (!samePos({ x, y }, keeperPos)) cells.push({ x, y });
  return cells;
};

/** 店を開くなら、部屋の隅に店主を立たせ、売り物を並べる */
export const stockShop = (
  rng: Rng,
  layout: Layout,
  options: { depth: number; firstId: number; avoid?: number },
): Stock => {
  const room = pickShopRoom(rng, layout, options);
  const rect = room === undefined ? undefined : layout.rooms[room];
  if (room === undefined || !rect)
    return { items: [], nextId: options.firstId };
  const keeper = createKeeper(layout.map, rect, options.firstId);
  const cells = shelfCells(rect, keeper.pos);
  let nextId = options.firstId + 1;
  const count = Math.min(cells.length, rng.int(SHOP.minItems, SHOP.maxItems));
  const items: FloorItem[] = [];
  for (let i = 0; i < count; i++) {
    const [pos] = cells.splice(rng.int(0, cells.length - 1), 1);
    const item = createItem(rng, nextId++, pickItemKind(rng, options.depth));
    if (pos) items.push({ pos, item, price: priceOf(item) });
  }
  return {
    items,
    keeper,
    shop: { room, keeper: keeper.id, angry: false },
    nextId,
  };
};

/** 部屋のどこかにお金を落とす。1 山の額は深いほど多い */
export const scatterGold = (
  rng: Rng,
  rooms: readonly RoomRect[],
  options: { depth: number; taken: readonly Pos[] },
): GoldPile[] => {
  const piles: GoldPile[] = [];
  const count = rng.int(GOLD.minPiles, GOLD.maxPiles);
  for (let i = 0; i < count; i++) {
    const room = rng.pick(rooms);
    const pos = {
      x: rng.int(room.x, room.x + room.w - 1),
      y: rng.int(room.y, room.y + room.h - 1),
    };
    const taken = [...options.taken, ...piles.map((p) => p.pos)];
    if (taken.some((t) => samePos(t, pos))) continue;
    const amount = rng.int(GOLD.minAmount, GOLD.maxAmount) * options.depth;
    piles.push({ pos, amount });
  }
  return piles;
};

/** 敵の何体かにお金を持たせる */
export const pocketGold = (
  rng: Rng,
  enemies: readonly Enemy[],
  depth: number,
): Enemy[] =>
  enemies.map((e) =>
    rng.int(1, GOLD.enemyOdds) === 1
      ? { ...e, gold: rng.int(GOLD.minAmount, GOLD.maxAmount) * depth }
      : e,
  );
