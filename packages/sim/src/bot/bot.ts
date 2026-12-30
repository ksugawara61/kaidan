import {
  type Action,
  type Dir,
  type GameState,
  INVENTORY_LIMIT,
  enemyAt,
  enemyCells,
  enemySize,
  type Pos,
  summarizeGame,
  tileAt,
  tileIndex,
} from "@kaidan/core";
import { canStep, firstStepTo, STEPS, walkable } from "./grid.ts";
import { chooseItemAction, isJunk } from "./items.ts";
import { chooseMartial } from "./martial.ts";
import { chooseSkill } from "./skills.ts";

/** 満腹度がこれ以上なら、階段へ向かう前に階を見て回る */
const EXPLORE_WHILE_FULL = 40;

/** 探索済みのマスのうち、隣にまだ見ていないマスがある床 */
const isFrontier = (state: GameState, p: Pos): boolean =>
  STEPS.some((s) => {
    const n = { x: p.x + s.x, y: p.y + s.y };
    return (
      n.x >= 0 &&
      n.y >= 0 &&
      n.x < state.map.width &&
      n.y < state.map.height &&
      !state.explored[tileIndex(state.map, n)]
    );
  });

/** 隣にいて角をまたがずに殴れる敵の向き */
const adjacentEnemy = (state: GameState): Dir | undefined => {
  const p = state.player.pos;
  const calm = state.shop && !state.shop.angry ? state.shop.keeper : -1;
  return STEPS.find((s) => {
    const n = { x: p.x + s.x, y: p.y + s.y };
    const enemy = enemyAt(state.enemies, n);
    return enemy !== undefined && enemy.id !== calm && canStep(state, p, s);
  })?.dir;
};

/** 最下階なら、ボスの隣のマスへ向かう（眠っていても起こして戦う） */
const toBoss = (state: GameState): Action | undefined => {
  const boss = state.enemies.find((e) => enemySize(e) > 1);
  if (!boss) return undefined;
  const cells = enemyCells(boss);
  return move(
    firstStepTo(state, (p) =>
      cells.some(
        (c) => Math.max(Math.abs(c.x - p.x), Math.abs(c.y - p.y)) === 1,
      ),
    ),
  );
};

const move = (dir: Dir | undefined): Action | undefined =>
  dir && { type: "move", dir };

/** 拾いに行く床の道具。持ち物がいっぱいなら拾わず、売り物・売るために置いた物・役に立たない物も除く */
const wanted = (state: GameState) =>
  state.inventory.length >= INVENTORY_LIMIT
    ? []
    : state.items.filter(
        (f) =>
          f.price === undefined &&
          f.selling === undefined &&
          !isJunk(state, f.item),
      );

/** 見えている床の道具・お金か、まだ見ていない所へ歩く */
const wander = (state: GameState): Action | undefined =>
  move(
    firstStepTo(state, (p) =>
      [...wanted(state), ...state.goldPiles].some(
        (f) => f.pos.x === p.x && f.pos.y === p.y,
      ),
    ),
  ) ??
  move(firstStepTo(state, (p) => walkable(state, p) && isFrontier(state, p)));

/** 階段の上なら降り、見えていれば向かう */
const toStairs = (state: GameState): Action | undefined => {
  if (tileAt(state.map, state.player.pos) === "stairs")
    return { type: "descend" };
  return move(firstStepTo(state, (p) => tileAt(state.map, p) === "stairs"));
};

/** 店主が確かめていれば答える。払えれば払い（売り）、払えなければ払わずに出る */
const answerKeeper = (state: GameState): Action | undefined => {
  const checkout = summarizeGame(state).checkout;
  if (!checkout) return undefined;
  return { type: "answer", choice: checkout.canPay ? "pay" : "leave" };
};

/** お腹に余裕があるうちは道具を拾い階を見て回り、余裕がなくなったか見終えたら階段へ向かう。どれもできなければ待つ */
const explore = (state: GameState): Action => {
  const full = state.fullness >= EXPLORE_WHILE_FULL;
  const next = full
    ? (wander(state) ?? toStairs(state))
    : (toStairs(state) ?? wander(state));
  return next ?? { type: "wait" };
};

/**
 * 決まった考え方で 1 手を選ぶボット。店主が確かめていれば答える。職業の技か持ち物を使うべきなら使い、隣の敵を殴る。
 * 最下階ならボスの隣へ向かう。ほかの階では、お腹に余裕があるうちは道具を拾い階を見て回り、
 * 余裕がなくなったか見終えたら階段へ向かう。どれもできなければその場で待つ
 */
export const chooseAction = (state: GameState): Action => {
  const item =
    answerKeeper(state) ??
    chooseSkill(state) ??
    chooseItemAction(state) ??
    chooseMartial(state);
  if (item) return item;
  const enemy = adjacentEnemy(state);
  if (enemy) return { type: "attack", dir: enemy };
  return toBoss(state) ?? explore(state);
};
