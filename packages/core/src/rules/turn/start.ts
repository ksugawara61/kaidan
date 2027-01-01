import { createItem } from "../../domain/game/shared/item/index.ts";
import { JOB_DEFS } from "../../domain/game/shared/job/index.ts";
import { HUNGER } from "../../domain/game/sub-domains/hero/sub-domains/hunger/index.ts";
import { createKnowledge } from "../../domain/game/sub-domains/knowledge/index.ts";
import type {
  Dungeon,
  Equipment,
  Bag,
  GameState,
  Item,
  Job,
} from "../../domain/game/types.ts";
import { fitLoadout } from "../../domain/shared/gear/index.ts";
import type { Loadout } from "../../domain/shared/material/types.ts";
import { createRng, seedToState } from "../../domain/shared/rng/index.ts";
import { updateVision } from "./descend.ts";
import { buildFloor } from "./floor.ts";

/**
 * 職業の初期装備（工房の装備を持ち込んだ枠はそれに差し替える）を、id から順に振った持ち物と、
 * それを装備した状態にする。どれも傷んでいない
 */
const carry = (
  job: Job,
  loadout: Loadout,
  id: number,
): { items: Item[]; equipment: Equipment } => {
  const fitted = fitLoadout(loadout);
  const slots = (["weapon", "shield"] as const).map((slot) => ({
    slot,
    kind: fitted[slot] ?? JOB_DEFS[job].starter[slot],
  }));
  const items = slots.map(({ kind }, i) => ({
    id: id + i,
    kind,
    count: 1,
    plus: 0,
  }));
  return {
    items,
    equipment: Object.fromEntries(slots.map(({ slot }, i) => [slot, id + i])),
  };
};

/** 最初に持ち歩く物。パンと職業・工房の装備だけで、お金も素材もない */
const startBag = (bread: Item, gear: ReturnType<typeof carry>): Bag => ({
  inventory: [bread, ...gear.items],
  equipment: gear.equipment,
  gold: 0,
  materials: {},
});

/**
 * シードと職業とダンジョンから新しい冒険を始める。loadout は工房から持ち込む装備で、ゲームの乱数を引かない
 * （持ち込んでも、同じシードなら同じマップで始まる）。職業で Lv 1 の能力と初期装備が決まる。
 * ダンジョンで最下階の深さとボスが決まる（地下 1 階の作りはどのダンジョンでも同じ）
 */
export const newGame = (
  seed: number,
  job: Job = "swordsman",
  dungeon: Dungeon = "deep",
  loadout: Loadout = {},
): GameState => {
  const rng = createRng(seedToState(seed));
  const { base } = JOB_DEFS[job];
  const player = { id: 0, ...base, maxHp: base.hp };
  const floor = buildFloor(rng, 1, player, 1);
  // 乱数を引く順は職業が入る前と同じにする（同じシードなら剣士は同じ冒険になる）
  const rngState = rng.state();
  // パンを 1 つ持って始める
  const { nextId, player: placedPlayer, ...placed } = floor;
  const bread = createItem(rng, nextId, "bread");
  const knowledge = createKnowledge(rng);
  const gear = carry(job, loadout, nextId + 1);
  return updateVision({
    version: 21,
    seed,
    dungeon,
    job,
    rngState,
    depth: 1,
    turn: 0,
    floor: placed,
    hero: {
      player: placedPlayer,
      facing: "down",
      level: 1,
      xp: 0,
      fullness: HUNGER.max,
      maxFullness: HUNGER.max,
    },
    bag: startBag(bread, gear),
    knowledge,
    log: ["地下 1 階に降り立った。"],
    events: [],
    status: "playing",
    nextId: nextId + 1 + gear.items.length,
  });
};
