import type { Room } from "../../../../systems/map/mapgen.ts";
import type { Rng } from "../../../shared/rng/index.ts";
import { samePos } from "../../shared/grid/index.ts";
import {
  createItem,
  ITEMS_PER_FLOOR,
  pickItemKind,
} from "../../shared/item/index.ts";
import {
  trapKindsAt,
  trapsPerFloorAt,
} from "../../sub-domains/floor/sub-domains/trap/index.ts";
import type { Trap } from "../../sub-domains/floor/sub-domains/trap/types.ts";
import type { FloorItem, Pos } from "../../types.ts";

/** 部屋のどれかのランダムなマス */
const randomCell = (rng: Rng, rooms: readonly Room[]): Pos => {
  const room = rng.pick(rooms);
  return {
    x: rng.int(room.x, room.x + room.w - 1),
    y: rng.int(room.y, room.y + room.h - 1),
  };
};

/** 部屋のどこかに道具を置く。階段・ほかの道具とは重ねない */
export const scatterItems = (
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
export const scatterTraps = (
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
