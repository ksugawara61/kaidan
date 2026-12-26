import { eat } from "../../domain/hunger/hunger.ts";
import { ITEM_DEFS, itemName } from "../../domain/item/items.ts";
import type { Rng } from "../../domain/rng/rng.ts";
import type { GameState, Item } from "../../domain/state/types.ts";
import { hurtEnemy, withLog } from "../combat/combat.ts";
import { throwItem } from "../throw/throw.ts";
import { takeOne } from "./inventory.ts";

/** 食べる・飲む・読むと、持ち物から 1 つ減る */
const consume = (state: GameState, item: Item, line: string): GameState => {
  const taken = takeOne(state, item).state;
  return { ...taken, log: withLog(taken.log, line) };
};

const drink = (state: GameState, item: Item): GameState => {
  const { power } = ITEM_DEFS[item.kind];
  const { player } = state;
  const drunk = consume(state, item, `${itemName(item)}を飲んだ。`);
  if (item.kind === "potion-strength")
    return { ...drunk, player: { ...player, atk: player.atk + power } };
  const maxHp = player.maxHp + (item.kind === "potion-life" ? power : 0);
  const hp = Math.min(maxHp, player.hp + power);
  return { ...drunk, player: { ...player, hp, maxHp } };
};

/** 雷は見えている敵すべてに、地図は階全体を見たことにする */
const read = (state: GameState, item: Item): GameState => {
  const done = consume(state, item, `${itemName(item)}を読んだ。`);
  if (item.kind === "tablet-map")
    return { ...done, explored: done.explored.map(() => true) };
  const { power } = ITEM_DEFS[item.kind];
  const seen = done.enemies.filter(
    (e) => done.visible[e.pos.y * done.map.width + e.pos.x],
  );
  return seen.reduce((s, enemy) => {
    const current = s.enemies.find((e) => e.id === enemy.id);
    return current ? hurtEnemy(s, current, power) : s;
  }, done);
};

/** 武器・盾を装備する。装備していれば外す */
const toggleEquip = (state: GameState, item: Item): GameState => {
  const slot = ITEM_DEFS[item.kind].category === "weapon" ? "weapon" : "shield";
  const wearing = state.equipment[slot] === item.id;
  const name = itemName(item);
  return {
    ...state,
    equipment: { ...state.equipment, [slot]: wearing ? undefined : item.id },
    log: withLog(
      state.log,
      wearing ? `${name}を外した。` : `${name}を装備した。`,
    ),
  };
};

/**
 * 持ち物を使う。食べ物は食べ、薬は飲み、石板は読み、武器・盾は装備し（外し）、
 * 矢は向いている方向へ撃つ。持っていなければ undefined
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
        ...consume(state, item, `${itemName(item)}を食べた。`),
        fullness: eat(state, ITEM_DEFS[item.kind].power),
      };
    case "potion":
      return drink(state, item);
    case "tablet":
      return read(state, item);
    case "weapon":
    case "shield":
      return toggleEquip(state, item);
    case "arrow":
      return throwItem(state, rng, id);
  }
};
