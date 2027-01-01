import { CONDITIONS } from "../../domain/game/shared/condition/index.ts";
import {
  BOSS_SEAL_TURNS,
  freshBoss,
  resistedTurns,
} from "../../domain/game/sub-domains/floor/sub-domains/boss/index.ts";
import { ENEMY_STATS } from "../../domain/game/sub-domains/floor/sub-domains/enemy/stats.ts";
import type { Enemy } from "../../domain/game/sub-domains/floor/sub-domains/enemy/types.ts";
import type { Condition, GameState } from "../../domain/game/types.ts";
import { withLog } from "../shared/index.ts";

/** ボスにかけた状態異常が何手効くか。眠り・鈍足はかけるたびに短くなり、封印は決まった手数、ほかは効かない */
const turnsFor = (state: GameState, condition: Condition): number => {
  if (condition === "sealed") return BOSS_SEAL_TURNS;
  if (condition !== "sleep" && condition !== "slow") return 0;
  return resistedTurns(condition, state.floor.boss?.resisted[condition] ?? 0);
};

/**
 * ボスに状態異常をかける。眠り・鈍足は短めに効き、かけるたびに効きにくくなり、やがて効かない。
 * 封印は大技を数手止める。眠りと封印は、予告中の大技を取り消す。混乱は効かない
 */
export const afflictBoss = (
  state: GameState,
  boss: Enemy,
  condition: Condition,
): GameState => {
  const name = ENEMY_STATS[boss.kind].name;
  const turns = turnsFor(state, condition);
  const fight = state.floor.boss ?? freshBoss();
  const counted =
    condition === "sleep" || condition === "slow"
      ? {
          ...fight,
          resisted: {
            ...fight.resisted,
            [condition]: (fight.resisted[condition] ?? 0) + 1,
          },
        }
      : fight;
  if (turns <= 0)
    return {
      ...state,
      floor: { ...state.floor, boss: counted },
      log: withLog(state.log, `${name}には効かなかった。`),
    };
  const { telegraph: _cancelled, ...calm } = counted;
  const stops = condition === "sleep" || condition === "sealed";
  return {
    ...state,
    floor: {
      ...state.floor,
      boss: stops ? calm : counted,
      enemies: state.floor.enemies.map((e) =>
        e.id === boss.id
          ? { ...e, conditions: { ...e.conditions, [condition]: turns } }
          : e,
      ),
    },
    log: withLog(state.log, `${name}は${CONDITIONS[condition].start}。`),
  };
};
