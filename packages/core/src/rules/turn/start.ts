import { HUNGER } from "../../domain/hunger/hunger.ts";
import { createItem } from "../../domain/item/items.ts";
import { JOB_DEFS } from "../../domain/job/jobs.ts";
import { createKnowledge } from "../../domain/knowledge/knowledge.ts";
import { createRng, seedToState } from "../../domain/rng/rng.ts";
import type { GameState, Job } from "../../domain/state/types.ts";
import { updateVision } from "./descend.ts";
import { buildFloor } from "./floor.ts";

/** シードと職業から新しい冒険を始める。職業で Lv 1 の能力と、呪いを見抜けるかが決まる */
export const newGame = (seed: number, job: Job = "swordsman"): GameState => {
  const rng = createRng(seedToState(seed));
  const { base, wardsCurses } = JOB_DEFS[job];
  const player = { id: 0, ...base, maxHp: base.hp };
  const floor = buildFloor(rng, 1, player, 1);
  // 乱数を引く順は職業が入る前と同じにする（同じシードなら剣士は同じ冒険になる）
  const rngState = rng.state();
  // パンを 1 つ持って始める
  const bread = createItem(rng, floor.nextId, "bread");
  const knowledge = createKnowledge(rng);
  return updateVision({
    version: 13,
    seed,
    job,
    rngState,
    depth: 1,
    turn: 0,
    map: floor.map,
    player: floor.player,
    facing: "down",
    level: 1,
    xp: 0,
    enemies: floor.enemies,
    items: floor.items,
    traps: floor.traps,
    rooms: floor.rooms,
    monsterHouse: floor.monsterHouse,
    gold: 0,
    goldPiles: floor.goldPiles,
    shop: floor.shop,
    inventory: [bread],
    equipment: {},
    knowledge: wardsCurses ? { ...knowledge, seesCurses: true } : knowledge,
    fullness: HUNGER.max,
    maxFullness: HUNGER.max,
    log: ["地下 1 階に降り立った。"],
    events: [],
    status: "playing",
    nextId: floor.nextId + 1,
  });
};
