import { chebyshev } from "../../domain/game/shared/grid/index.ts";
import { ITEM_DEFS } from "../../domain/game/shared/item/defs.ts";
import { JOB_DEFS } from "../../domain/game/shared/job/index.ts";
import { replaceItem } from "../../domain/game/sub-domains/bag/index.ts";
import {
  isDull,
  rustItem,
  sharpenItem,
  WEAR,
  wearOnce,
} from "../../domain/game/sub-domains/bag/sub-domains/wear/index.ts";
import { enemyCells } from "../../domain/game/sub-domains/floor/sub-domains/enemy/footprint.ts";
import type { GameState, Item } from "../../domain/game/types.ts";
import type { Rng } from "../../domain/shared/rng/index.ts";
import { takeOne } from "../inventory/index.ts";
import { withLog } from "../shared/index.ts";
import { isCalmKeeper } from "../shop/index.ts";

type Slot = "weapon" | "shield";

/** 装備している武器・盾 */
const equipped = (state: GameState): Item[] =>
  state.bag.inventory.filter(
    (i) =>
      i.id === state.bag.equipment.weapon ||
      i.id === state.bag.equipment.shield,
  );

/** 持ち物の同じ id を item に入れ替えた状態 */
const withItem = (state: GameState, item: Item): GameState => ({
  ...state,
  bag: replaceItem(state.bag, item),
});

/** 傷んで強さが下がったときの記録 */
const DULL_LINES: Readonly<Record<Slot, string>> = {
  weapon: "{name}の刃がこぼれた。",
  shield: "{name}がへこんだ。",
};

/**
 * 装備している slot を 1 回使った（武器は敵に当てた、盾は攻撃を受けた）。
 * 職業ごとの回数がたまると強さが 1 下がり、記録に出す。装備していなければそのまま
 */
export const wearSlot = (state: GameState, slot: Slot): GameState => {
  const item = state.bag.inventory.find(
    (i) => i.id === state.bag.equipment[slot],
  );
  if (!item) return state;
  const worn = wearOnce(item, JOB_DEFS[state.job].wearEvery);
  const replaced = withItem(state, worn);
  if (worn.plus === item.plus) return replaced;
  const line = DULL_LINES[slot].replace("{name}", ITEM_DEFS[item.kind].name);
  return { ...replaced, log: withLog(state.log, line) };
};

/** 装備している武器か盾が錆びて、強さが一気に下がる */
export const rustGear = (state: GameState, rng: Rng): GameState => {
  const worn = equipped(state);
  const target = worn[rng.int(0, worn.length - 1)];
  if (!target) return state;
  const name = ITEM_DEFS[target.kind].name;
  return {
    ...withItem(state, rustItem(target)),
    log: withLog(state.log, `${name}が錆びた。`),
  };
};

/** 隣（ボスは 2 × 2 のどこか）に、店主でない敵がいる */
const enemyNear = (state: GameState): boolean =>
  state.floor.enemies.some(
    (e) =>
      !isCalmKeeper(state, e) &&
      enemyCells(e).some((c) => chebyshev(c, state.hero.player.pos) <= 1),
  );

/** 砥石か */
export const isWhetstone = (item: Item | undefined): boolean =>
  item !== undefined && ITEM_DEFS[item.kind].category === "tool";

/** 研げない理由（敵が隣にいる・傷んでいない）。研げるなら undefined */
export const refuseSharpen = (state: GameState): string | undefined => {
  if (enemyNear(state)) return "敵が近くて研げない。";
  const worn = equipped(state).some((i) => isDull(i) || (i.wear ?? 0) > 0);
  return worn ? undefined : "研ぐほど傷んでいない。";
};

/** 研ぎ終えた。砥石を 1 つ使い、装備している武器と盾を元の強さに戻す */
const finish = (state: GameState, whetstone: Item): GameState => {
  const used = takeOne(state, whetstone).state;
  const sharp = equipped(used).reduce(
    (s, i) => withItem(s, sharpenItem(i)),
    used,
  );
  return { ...sharp, log: withLog(sharp.log, "研ぎ終えた。切れ味が戻った！") };
};

/** 研いでいる途中で、敵が隣に来たか攻撃を受けた */
const disturbed = (before: GameState, after: GameState): boolean =>
  enemyNear(after) || after.hero.player.hp < before.hero.player.hp;

/**
 * 砥石で研ぐ。WEAR.sharpenTurns 手のあいだ動かず（1 手ごとに pass で敵の手番などを進める）、
 * 研ぎ終えると武器と盾が元の強さに戻る。途中で敵が隣に来るか攻撃を受けると手が止まり、
 * 砥石は使わずに残る（それまでの手番は使ったまま）
 */
export const sharpen = (
  state: GameState,
  whetstone: Item,
  pass: (state: GameState) => GameState,
): GameState => {
  let current: GameState = {
    ...state,
    log: withLog(state.log, "砥石で研ぎはじめた。"),
  };
  for (let turn = 1; turn <= WEAR.sharpenTurns; turn++) {
    const next = pass(current);
    if (next.status !== "playing") return next;
    if (turn < WEAR.sharpenTurns && disturbed(current, next))
      return { ...next, log: withLog(next.log, "研ぐ手が止まった。") };
    current = next;
  }
  return finish(current, whetstone);
};
