import { createItem } from "#game/shared/item/index.ts";
import { JOB_DEFS } from "#game/shared/job/index.ts";
import { HUNGER } from "#game/sub-domains/hero/sub-domains/hunger/index.ts";
import { createKnowledge } from "#game/sub-domains/knowledge/index.ts";
import type {
  Dungeon,
  Equipment,
  Bag,
  GameState,
  Item,
  Job,
} from "#game/types.ts";
import { fitLoadout } from "#shared/gear/index.ts";
import type { Loadout } from "#shared/material/types.ts";
import { createRng, seedToState } from "#shared/rng/index.ts";
import { updateVision } from "./descend.ts";
import { buildFloor } from "./floor.ts";

/**
 * 職業の初期装備（工房の装備を持ち込んだ枠はそれに差し替える）を、id から順に振って装備の枠に入れる。
 * どれも傷んでいない
 */
const carry = (job: Job, loadout: Loadout, id: number): Equipment => {
  const fitted = fitLoadout(loadout);
  const gear = (slot: "weapon" | "shield", n: number): Item => ({
    id: id + n,
    kind: fitted[slot] ?? JOB_DEFS[job].starter[slot],
    count: 1,
    plus: 0,
  });
  return { weapon: gear("weapon", 0), shield: gear("shield", 1) };
};

/** 最初に持ち歩く物。持ち物はパンだけで、装備は職業・工房の物。お金も素材もない */
const startBag = (bread: Item, equipment: Equipment): Bag => ({
  inventory: [bread],
  equipment,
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
  const floor = buildFloor(rng, 1, player, { firstId: 1, dungeon });
  // 乱数を引く順は職業が入る前と同じにする（同じシードなら剣士は同じ冒険になる）
  const rngState = rng.state();
  // パンを 1 つ持って始める
  const { nextId, player: placedPlayer, ...placed } = floor;
  const bread = createItem(rng, nextId, "bread");
  const knowledge = createKnowledge(rng);
  const gear = carry(job, loadout, nextId + 1);
  return updateVision({
    version: 22,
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
    nextId: nextId + 3,
  });
};
