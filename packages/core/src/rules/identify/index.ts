import { itemName } from "../../domain/game/shared/item/index.ts";
import {
  displayName,
  identify,
  isIdentified,
  isUnknownItem,
  isUnidentifiedKind,
} from "../../domain/game/sub-domains/knowledge/index.ts";
import type { GameState, Item, ItemKind } from "../../domain/game/types.ts";
import type { Rng } from "../../domain/shared/rng/index.ts";
import { withLog } from "../shared/index.ts";

/** 付けられる名前の長さ */
export const LABEL_LIMIT = 12;

/** プレイヤーに見える名前 */
export const nameOf = (state: GameState, item: Item): string =>
  displayName(state.knowledge, item);

/** 使った種類を分かったことにする。初めて分かったら本当の名前を記録に出す */
export const learnKind = (state: GameState, kind: ItemKind): GameState => {
  if (isIdentified(state.knowledge, kind)) return state;
  const knowledge = identify(state.knowledge, kind);
  const name = itemName({ id: 0, kind, count: 1, plus: 0 });
  return { ...state, knowledge, log: withLog(state.log, `${name}だった。`) };
};

/** 分かっていない持ち物から 1 つ選んで識別する。なければ何も起きない */
export const identifyOne = (state: GameState, rng: Rng): GameState => {
  const unknown = state.bag.inventory.filter((i) =>
    isUnknownItem(state.knowledge, i),
  );
  const target = unknown[rng.int(0, unknown.length - 1)];
  if (!target)
    return { ...state, log: withLog(state.log, "何も起きなかった。") };
  const before = nameOf(state, target);
  const knowledge = identify(state.knowledge, target.kind);
  const after = displayName(knowledge, target);
  return {
    ...state,
    knowledge,
    log: withLog(state.log, `${before}は${after}だった。`),
  };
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
  const item = state.bag.inventory.find((i) => i.id === id);
  if (!item || !isUnidentifiedKind(item.kind)) return undefined;
  if (isIdentified(state.knowledge, item.kind)) return undefined;
  const label = text.trim().slice(0, LABEL_LIMIT);
  const { [item.kind]: _old, ...rest } = state.knowledge.notes;
  const notes = label ? { ...rest, [item.kind]: label } : rest;
  return { ...state, knowledge: { ...state.knowledge, notes } };
};
