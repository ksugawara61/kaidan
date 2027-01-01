import { computeFov } from "../../../../systems/fov/fov.ts";
import type { Rng } from "../../../shared/rng/index.ts";
import { equipmentBonus } from "../../sub-domains/bag/index.ts";
import { enterHouse } from "../../sub-domains/floor/rules/index.ts";
import { watchShop } from "../../sub-domains/floor/sub-domains/shop/rules/index.ts";
import { stepOnTrap } from "../../sub-domains/floor/sub-domains/trap/rules/index.ts";
import {
  digest,
  nextHp,
} from "../../sub-domains/hero/sub-domains/hunger/index.ts";
import type { GameState } from "../../types.ts";
import { enemyRounds, tickPlayer } from "../condition/index.ts";
import { collectUnderfoot } from "../gather/index.ts";
import { setPlayerHp, withLog } from "../shared/index.ts";
import { FOV_RADIUS, goDown, updateVision } from "./descend.ts";
import { enemiesAct } from "./enemy-turn.ts";

/** 落とし穴に落ちたときのダメージ */
const PIT_DAMAGE = 3;

/** 敵の手番、満腹度、自然回復、死亡判定 */
export const endTurn = (before: GameState, rng: Rng): GameState => {
  const state = watchShop(before);
  const visible = computeFov(
    state.floor.map,
    state.hero.player.pos,
    FOV_RADIUS,
  );
  const armor = equipmentBonus(state.bag.inventory, state.bag.equipment).def;
  let acted = state;
  for (let r = enemyRounds(state); r > 0 && acted.hero.player.hp > 0; r--)
    acted = enemiesAct(acted, { rng, visible, armor });
  const turn = state.turn + 1;
  const hunger = digest(state.hero.fullness, turn);
  const hp = nextHp(acted.hero.player, turn, hunger.starving);
  const lines = hunger.message ? [hunger.message] : [];
  if (hp <= 0) lines.push(`地下 ${state.depth} 階で力尽きた……`);
  const hurt = setPlayerHp(acted, hp);
  return updateVision(
    tickPlayer({
      ...hurt,
      rngState: rng.state(),
      turn,
      hero: { ...hurt.hero, fullness: hunger.fullness },
      log: withLog(acted.log, ...lines),
      status: hp <= 0 ? "dead" : "playing",
    }),
  );
};

/** 歩いたあと。お金と素材を拾い、モンスターハウスに入れば敵が起き、罠を踏み、落とし穴なら次の階へ落ちる（最下階には罠がない） */
export const afterMove = (state: GameState, rng: Rng): GameState => {
  const trapped = stepOnTrap(enterHouse(collectUnderfoot(state)), rng);
  if (!trapped.fell) return endTurn(trapped.state, rng);
  return goDown(trapped.state, rng, {
    hpChange: -PIT_DAMAGE,
    line: "地下 {depth} 階に落ちた。",
  });
};
