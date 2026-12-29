import { isGear, itemName } from "../../domain/item/items.ts";
import { JOB_DEFS } from "../../domain/job/jobs.ts";
import {
  displayName,
  identify,
  isIdentified,
  isUnknownItem,
  isUnidentifiedKind,
} from "../../domain/knowledge/knowledge.ts";
import type { Rng } from "../../domain/rng/rng.ts";
import type { GameState, Item, ItemKind } from "../../domain/state/types.ts";
import { withLog } from "../combat/combat.ts";

/** 付けられる名前の長さ */
export const LABEL_LIMIT = 12;

/** プレイヤーに見える名前 */
export const nameOf = (state: GameState, item: Item): string =>
  displayName(state.knowledge, item);

/** 装備していて呪われているので、外す・置く・投げるができない（呪いを見抜ける職業なら外せる） */
export const isStuck = (state: GameState, item: Item): boolean => {
  const { weapon, shield } = state.equipment;
  if (JOB_DEFS[state.job].wardsCurses) return false;
  return item.cursed === true && (weapon === item.id || shield === item.id);
};

/** 使った種類を分かったことにする。初めて分かったら本当の名前を記録に出す */
export const learnKind = (state: GameState, kind: ItemKind): GameState => {
  if (isIdentified(state.knowledge, kind)) return state;
  const knowledge = identify(state.knowledge, kind);
  const name = itemName({ id: 0, kind, count: 1, plus: 0 });
  return { ...state, knowledge, log: withLog(state.log, `${name}だった。`) };
};

/** 持ち物の 1 つの +値と呪いを分かったことにする */
const reveal = (state: GameState, id: number): GameState => ({
  ...state,
  inventory: state.inventory.map((i) =>
    i.id === id ? { ...i, known: true } : i,
  ),
});

/** 分かっていない持ち物から 1 つ選んで識別する。なければ何も起きない */
export const identifyOne = (state: GameState, rng: Rng): GameState => {
  const unknown = state.inventory.filter((i) =>
    isUnknownItem(state.knowledge, i),
  );
  const target = unknown[rng.int(0, unknown.length - 1)];
  if (!target)
    return { ...state, log: withLog(state.log, "何も起きなかった。") };
  const before = nameOf(state, target);
  const revealed = reveal(state, target.id);
  const knowledge = identify(revealed.knowledge, target.kind);
  const after = displayName(knowledge, { ...target, known: true });
  return {
    ...revealed,
    knowledge,
    log: withLog(state.log, `${before}は${after}だった。`),
  };
};

/** 持ち物の呪いをすべて解く */
export const purify = (state: GameState): GameState => ({
  ...state,
  inventory: state.inventory.map((i) =>
    i.cursed ? { ...i, cursed: false } : i,
  ),
  log: withLog(state.log, "持ち物の呪いが解けた。"),
});

/** 武器・盾を装備して +値と呪いが分かる。呪われていたら記録に出す */
export const wearGear = (state: GameState, item: Item): GameState => {
  const revealed = isGear(item.kind) ? reveal(state, item.id) : state;
  if (!item.cursed) return revealed;
  return { ...revealed, log: withLog(revealed.log, "呪われている！") };
};

/**
 * 分からない種類の道具に名前を付ける（手番を使わない）。空なら名前を消す。
 * 持っていない・もう分かっている種類なら undefined
 */
export const labelItem = (
  state: GameState,
  id: number,
  text: string,
): GameState | undefined => {
  const item = state.inventory.find((i) => i.id === id);
  if (!item || !isUnidentifiedKind(item.kind)) return undefined;
  if (isIdentified(state.knowledge, item.kind)) return undefined;
  const label = text.trim().slice(0, LABEL_LIMIT);
  const { [item.kind]: _old, ...rest } = state.knowledge.notes;
  const notes = label ? { ...rest, [item.kind]: label } : rest;
  return { ...state, knowledge: { ...state.knowledge, notes } };
};
