import { fitLoadout } from "../../domain/gear/gear.ts";
import { HUNGER } from "../../domain/hunger/hunger.ts";
import { createItem } from "../../domain/item/items.ts";
import { JOB_DEFS } from "../../domain/job/jobs.ts";
import { createKnowledge } from "../../domain/knowledge/knowledge.ts";
import { createRng, seedToState } from "../../domain/rng/rng.ts";
import type { Loadout } from "../../domain/state/material.ts";
import type {
  Dungeon,
  Equipment,
  GameState,
  Item,
  Job,
} from "../../domain/state/types.ts";
import { updateVision } from "./descend.ts";
import { buildFloor } from "./floor.ts";

/**
 * 持ち込む工房の装備を、id から順に振った持ち物と、それを装備した状態にする。
 * 工房の装備は +0 で呪われておらず、強さが分かっている
 */
const carry = (
  loadout: Loadout,
  id: number,
): { items: Item[]; equipment: Equipment } => {
  const slots = (["weapon", "shield"] as const).flatMap((slot) => {
    const kind = fitLoadout(loadout)[slot];
    return kind ? [{ slot, kind }] : [];
  });
  const items = slots.map(({ kind }, i) => ({
    id: id + i,
    kind,
    count: 1,
    plus: 0,
    known: true,
  }));
  return {
    items,
    equipment: Object.fromEntries(slots.map(({ slot }, i) => [slot, id + i])),
  };
};

/**
 * シードと職業とダンジョンから新しい冒険を始める。loadout は工房から持ち込む装備で、ゲームの乱数を引かない
 * （持ち込んでも、同じシードなら同じマップで始まる）。職業で Lv 1 の能力と、呪いを見抜けるかが決まる。
 * ダンジョンで最下階の深さとボスが決まる（地下 1 階の作りはどのダンジョンでも同じ）
 */
export const newGame = (
  seed: number,
  job: Job = "swordsman",
  dungeon: Dungeon = "deep",
  loadout: Loadout = {},
): GameState => {
  const rng = createRng(seedToState(seed));
  const { base, wardsCurses } = JOB_DEFS[job];
  const player = { id: 0, ...base, maxHp: base.hp };
  const floor = buildFloor(rng, 1, player, 1);
  // 乱数を引く順は職業が入る前と同じにする（同じシードなら剣士は同じ冒険になる）
  const rngState = rng.state();
  // パンを 1 つ持って始める
  const { nextId, ...placed } = floor;
  const bread = createItem(rng, nextId, "bread");
  const knowledge = createKnowledge(rng);
  const gear = carry(loadout, nextId + 1);
  return updateVision({
    version: 16,
    seed,
    dungeon,
    job,
    rngState,
    depth: 1,
    turn: 0,
    facing: "down",
    level: 1,
    xp: 0,
    ...placed,
    gold: 0,
    materials: {},
    inventory: [bread, ...gear.items],
    equipment: gear.equipment,
    knowledge: wardsCurses ? { ...knowledge, seesCurses: true } : knowledge,
    fullness: HUNGER.max,
    maxFullness: HUNGER.max,
    log: ["地下 1 階に降り立った。"],
    events: [],
    status: "playing",
    nextId: nextId + 1 + gear.items.length,
  });
};
