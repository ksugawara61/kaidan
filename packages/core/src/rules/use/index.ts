import { ITEM_DEFS } from "../../domain/game/shared/item/defs.ts";
import {
  slotOf,
  toggleEquip,
} from "../../domain/game/sub-domains/bag/index.ts";
import { eat } from "../../domain/game/sub-domains/hero/sub-domains/hunger/index.ts";
import type { GameState, Item } from "../../domain/game/types.ts";
import type { Rng } from "../../domain/shared/rng/index.ts";
import {
  afflictPlayer,
  afflictVisible,
  ITEM_CONDITIONS,
} from "../condition/index.ts";
import { identifyOne, learnKind, nameOf } from "../identify/index.ts";
import { takeOne } from "../inventory/index.ts";
import { setPlayerHp, withLog } from "../shared/index.ts";
import { blast, zapStaff } from "../staff/index.ts";
import { throwItem } from "../throw/index.ts";

/** 食べる・飲む・読むと、持ち物から 1 つ減る。薬・石板は種類が分かる */
const consume = (state: GameState, item: Item, verb: string): GameState => {
  const taken = takeOne(state, item).state;
  const used = {
    ...taken,
    log: withLog(taken.log, `${nameOf(state, item)}を${verb}。`),
  };
  return learnKind(used, item.kind);
};

const drink = (state: GameState, item: Item): GameState => {
  const { power } = ITEM_DEFS[item.kind];
  const { player } = state.hero;
  const drunk = consume(state, item, "飲んだ");
  const condition = ITEM_CONDITIONS[item.kind];
  if (condition) return afflictPlayer(drunk, condition);
  switch (item.kind) {
    case "potion-strength":
      return {
        ...drunk,
        hero: { ...drunk.hero, player: { ...player, atk: player.atk + power } },
      };
    case "potion-poison":
      const poisoned = setPlayerHp(drunk, Math.max(1, player.hp - power));
      return {
        ...poisoned,
        hero: {
          ...poisoned.hero,
          player: { ...poisoned.hero.player, atk: Math.max(1, player.atk - 1) },
        },
        log: withLog(drunk.log, "毒だ！ 力が抜けた。"),
      };
    default: {
      const maxHp = player.maxHp + (item.kind === "potion-life" ? power : 0);
      const hp = Math.min(maxHp, player.hp + power);
      return {
        ...drunk,
        hero: { ...drunk.hero, player: { ...player, hp, maxHp } },
      };
    }
  }
};

const read = (state: GameState, rng: Rng, item: Item): GameState => {
  const done = consume(state, item, "読んだ");
  const { power } = ITEM_DEFS[item.kind];
  switch (item.kind) {
    case "tablet-map":
      return {
        ...done,
        floor: { ...done.floor, explored: done.floor.explored.map(() => true) },
      };
    case "tablet-identify":
      return identifyOne(done, rng);
    case "tablet-sleep":
      return afflictVisible(done, "sleep");
    case "tablet-hunger":
      return {
        ...done,
        hero: {
          ...done.hero,
          fullness: Math.max(0, done.hero.fullness - power),
        },
        log: withLog(done.log, "おなかが減った。"),
      };
    default:
      return blast(done, power);
  }
};

/** 武器・盾を装備する。装備していれば外す */
const equip = (state: GameState, item: Item): GameState => {
  const off = state.bag.equipment[slotOf(item)] === item.id;
  const name = nameOf(state, item);
  return {
    ...state,
    bag: toggleEquip(state.bag, item),
    log: withLog(state.log, off ? `${name}を外した。` : `${name}を装備した。`),
  };
};

/**
 * 持ち物を使う。食べ物は食べ、薬は飲み、石板は読み、武器・盾は装備し（外し）、
 * 矢は向いている方向へ撃ち、杖は向いている方向へ振る。持っていなければ undefined。
 * 砥石は何手もかけて研ぐので、ここでは扱わない（rules/wear の sharpen。足元の砥石も使えない）
 */
export const useItem = (
  state: GameState,
  rng: Rng,
  id: number,
): GameState | undefined => {
  const item = state.bag.inventory.find((i) => i.id === id);
  if (!item) return undefined;
  switch (ITEM_DEFS[item.kind].category) {
    case "food": {
      const eaten = consume(state, item, "食べた");
      const fullness = eat(state.hero, ITEM_DEFS[item.kind].power);
      return { ...eaten, hero: { ...eaten.hero, fullness } };
    }
    case "potion":
      return drink(state, item);
    case "tablet":
      return read(state, rng, item);
    case "weapon":
    case "shield":
      return equip(state, item);
    case "arrow":
      return throwItem(state, rng, id);
    case "staff":
      return zapStaff(state, item);
    case "tool":
      return undefined;
  }
};
