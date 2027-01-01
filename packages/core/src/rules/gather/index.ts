import { samePos } from "../../domain/game/shared/grid/index.ts";
import { FLOOR_MATERIALS } from "../../domain/game/sub-domains/floor/index.ts";
import type {
  GameState,
  MaterialPile,
  Pos,
  RoomRect,
} from "../../domain/game/types.ts";
import {
  addMaterials,
  MATERIAL_DEFS,
} from "../../domain/shared/material/index.ts";
import { createRng } from "../../domain/shared/rng/index.ts";
import { withLog } from "../shared/index.ts";
import { collectGold } from "../shop/index.ts";

/** 床の素材を置く乱数の種を、ゲームの乱数の状態からずらす数 */
const SALT = 0x5bd1e995;

/**
 * 部屋のどこかに素材を置く。rngState（その階を作り始めたときのゲームの乱数の状態）から別の乱数を作るので、
 * ゲームの乱数を引かない（素材を置いても、マップ・敵・道具は前と同じになる）。taken のマスには置かない
 */
export const scatterMaterials = (
  rngState: number,
  rooms: readonly RoomRect[],
  taken: readonly Pos[],
): MaterialPile[] => {
  const rng = createRng(rngState ^ SALT);
  const piles: MaterialPile[] = [];
  if (rooms.length === 0) return piles;
  for (let i = 0; i < FLOOR_MATERIALS.tries; i++) {
    const hit = rng.int(0, 99) < FLOOR_MATERIALS.percent;
    const room = rng.pick(rooms);
    const pos = {
      x: rng.int(room.x, room.x + room.w - 1),
      y: rng.int(room.y, room.y + room.h - 1),
    };
    const kind = rng.pick(FLOOR_MATERIALS.kinds);
    const blocked = [...taken, ...piles.map((p) => p.pos)].some((t) =>
      samePos(t, pos),
    );
    if (hit && !blocked) piles.push({ pos, kind });
  }
  return piles;
};

/** 足元の素材を拾う（持ち物の枠は使わない） */
export const collectMaterial = (state: GameState): GameState => {
  const pile = state.floor.materialPiles.find((p) =>
    samePos(p.pos, state.hero.player.pos),
  );
  if (!pile) return state;
  return {
    ...state,
    bag: {
      ...state.bag,
      materials: addMaterials(state.bag.materials, { [pile.kind]: 1 }),
    },
    floor: {
      ...state.floor,
      materialPiles: state.floor.materialPiles.filter((p) => p !== pile),
    },
    log: withLog(state.log, `${MATERIAL_DEFS[pile.kind].name}を拾った。`),
  };
};

/** 足元のお金と素材を拾う（歩いたあと） */
export const collectUnderfoot = (state: GameState): GameState =>
  collectMaterial(collectGold(state));
