import { samePos, tileAt } from "../../domain/game/shared/grid/index.ts";
import {
  createItem,
  pickItemKind,
} from "../../domain/game/shared/item/index.ts";
import type { Enemy } from "../../domain/game/sub-domains/floor/sub-domains/enemy/types.ts";
import {
  GOLD,
  priceOf,
  SHOP,
} from "../../domain/game/sub-domains/floor/sub-domains/shop/index.ts";
import type { Shop } from "../../domain/game/sub-domains/floor/sub-domains/shop/types.ts";
import type {
  FloorItem,
  FloorMap,
  GoldPile,
  Pos,
  RoomRect,
} from "../../domain/game/types.ts";
import type { Rng } from "../../domain/shared/rng/index.ts";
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

/** 部屋の中のマス（上の行から） */
const cellsOf = (rect: RoomRect): Pos[] =>
  Array.from({ length: rect.w * rect.h }, (_cell, i) => ({
    x: rect.x + (i % rect.w),
    y: rect.y + Math.floor(i / rect.w),
  }));

/** 風呂敷の外で、風呂敷の上下左右に接するマス */
const besideMat = (mat: RoomRect, p: Pos): boolean => {
  if (roomAt([mat], p)) return false;
  const dx = Math.max(mat.x - p.x, 0, p.x - (mat.x + mat.w - 1));
  const dy = Math.max(mat.y - p.y, 0, p.y - (mat.y + mat.h - 1));
  return dx + dy === 1;
};

/** 店の作り。風呂敷を敷く所と、その脇の店主の立つ所 */
type Arrangement = { readonly mat: RoomRect; readonly keeper: Pos };

/**
 * 部屋の中に風呂敷を敷き、店主を風呂敷の脇に立たせる。店主は出入り口をふさがない所を選ぶ
 * （どこもふさぐなら、ふさいでもよい）。部屋が狭くて店主の立つ所がなければ undefined
 */
const arrange = (
  rng: Rng,
  map: FloorMap,
  rect: RoomRect,
): Arrangement | undefined => {
  const mats = cellsOf({
    ...rect,
    w: rect.w - SHOP.mat + 1,
    h: rect.h - SHOP.mat + 1,
  }).map((p) => ({ ...p, w: SHOP.mat, h: SHOP.mat }));
  const all = mats.flatMap((mat) =>
    cellsOf(rect)
      .filter((p) => besideMat(mat, p))
      .map((keeper) => ({ mat, keeper })),
  );
  const clear = all.filter((l) => awayFromDoors(map, rect, l.keeper));
  const choices = clear.length > 0 ? clear : all;
  return choices.length > 0 ? rng.pick(choices) : undefined;
};

/** 店主を立たせる */
const createKeeper = (pos: Pos, id: number): Enemy => ({
  id,
  kind: "shopkeeper",
  pos,
  ...KEEPER,
  maxHp: KEEPER.hp,
  energy: 0,
});

/** 店を開くなら、部屋に風呂敷を敷いて売り物を並べ、その脇に店主を立たせる */
export const stockShop = (
  rng: Rng,
  layout: Layout,
  options: { depth: number; firstId: number; avoid?: number },
): Stock => {
  const room = pickShopRoom(rng, layout, options);
  const rect = room === undefined ? undefined : layout.rooms[room];
  const arranged = rect && arrange(rng, layout.map, rect);
  if (room === undefined || !arranged)
    return { items: [], nextId: options.firstId };
  const keeper = createKeeper(arranged.keeper, options.firstId);
  const cells = cellsOf(arranged.mat);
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
    shop: { room, keeper: keeper.id, angry: false, mat: arranged.mat },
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
