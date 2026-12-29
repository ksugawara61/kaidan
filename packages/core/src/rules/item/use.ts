import { eat } from "../../domain/hunger/hunger.ts";
import { ITEM_DEFS } from "../../domain/item/defs.ts";
import type { Rng } from "../../domain/rng/rng.ts";
import type { GameState, Item } from "../../domain/state/types.ts";
import { hurtEnemy, setPlayerHp, withLog } from "../combat/combat.ts";
import {
  afflictPlayer,
  afflictVisible,
  ITEM_CONDITIONS,
} from "../condition/condition.ts";
import {
  identifyOne,
  isStuck,
  learnKind,
  nameOf,
  purify,
  wearGear,
} from "../identify/identify.ts";
import { zapStaff } from "../staff/staff.ts";
import { throwItem } from "../throw/throw.ts";
import { takeOne } from "./inventory.ts";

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
  const { player } = state;
  const drunk = consume(state, item, "飲んだ");
  const condition = ITEM_CONDITIONS[item.kind];
  if (condition) return afflictPlayer(drunk, condition);
  switch (item.kind) {
    case "potion-strength":
      return { ...drunk, player: { ...player, atk: player.atk + power } };
    case "potion-poison":
      const poisoned = setPlayerHp(drunk, Math.max(1, player.hp - power));
      return {
        ...poisoned,
        player: { ...poisoned.player, atk: Math.max(1, player.atk - 1) },
        log: withLog(drunk.log, "毒だ！ 力が抜けた。"),
      };
    default: {
      const maxHp = player.maxHp + (item.kind === "potion-life" ? power : 0);
      const hp = Math.min(maxHp, player.hp + power);
      return { ...drunk, player: { ...player, hp, maxHp } };
    }
  }
};

/** 雷は見えている敵すべてに */
const blast = (state: GameState, power: number): GameState => {
  const seen = state.enemies.filter(
    (e) => state.visible[e.pos.y * state.map.width + e.pos.x],
  );
  return seen.reduce((s, enemy) => {
    const current = s.enemies.find((e) => e.id === enemy.id);
    return current ? hurtEnemy(s, current, power) : s;
  }, state);
};

const read = (state: GameState, rng: Rng, item: Item): GameState => {
  const done = consume(state, item, "読んだ");
  const { power } = ITEM_DEFS[item.kind];
  switch (item.kind) {
    case "tablet-map":
      return { ...done, explored: done.explored.map(() => true) };
    case "tablet-identify":
      return identifyOne(done, rng);
    case "tablet-purify":
      return purify(done);
    case "tablet-sleep":
      return afflictVisible(done, "sleep");
    case "tablet-hunger":
      return {
        ...done,
        fullness: Math.max(0, done.fullness - power),
        log: withLog(done.log, "おなかが減った。"),
      };
    default:
      return blast(done, power);
  }
};

/** 武器・盾を装備する。装備していれば外す。呪われた装備は外せない */
const toggleEquip = (state: GameState, item: Item): GameState => {
  const slot = ITEM_DEFS[item.kind].category === "weapon" ? "weapon" : "shield";
  const wearing = state.inventory.find((i) => i.id === state.equipment[slot]);
  if (wearing && isStuck(state, wearing))
    return {
      ...state,
      log: withLog(
        state.log,
        `${nameOf(state, wearing)}は呪われていて外せない！`,
      ),
    };
  const off = wearing?.id === item.id;
  const name = nameOf(state, item);
  const next = {
    ...state,
    equipment: { ...state.equipment, [slot]: off ? undefined : item.id },
    log: withLog(state.log, off ? `${name}を外した。` : `${name}を装備した。`),
  };
  return off ? next : wearGear(next, item);
};

/**
 * 持ち物を使う。食べ物は食べ、薬は飲み、石板は読み、武器・盾は装備し（外し）、
 * 矢は向いている方向へ撃ち、杖は向いている方向へ振る。持っていなければ undefined
 */
export const useItem = (
  state: GameState,
  rng: Rng,
  id: number,
): GameState | undefined => {
  const item = state.inventory.find((i) => i.id === id);
  if (!item) return undefined;
  switch (ITEM_DEFS[item.kind].category) {
    case "food":
      return {
        ...consume(state, item, "食べた"),
        fullness: eat(state, ITEM_DEFS[item.kind].power),
      };
    case "potion":
      return drink(state, item);
    case "tablet":
      return read(state, rng, item);
    case "weapon":
    case "shield":
      return toggleEquip(state, item);
    case "arrow":
      return throwItem(state, rng, id);
    case "staff":
      return zapStaff(state, item);
  }
};
