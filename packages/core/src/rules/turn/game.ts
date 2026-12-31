import { digest } from "../../domain/hunger/hunger.ts";
import { equipmentBonus } from "../../domain/item/items.ts";
import { createRng, type Rng } from "../../domain/rng/rng.ts";
import type { Action, ShopAnswer } from "../../domain/state/action.ts";
import type { Loadout } from "../../domain/state/material.ts";
import type {
  Dir,
  Dungeon,
  GameEvent,
  GameState,
  Item,
  Job,
  SkillKind,
} from "../../domain/state/types.ts";
import { computeFov } from "../../systems/fov/fov.ts";
import { settleLair } from "../boss/boss.ts";
import { answerPrompt, promptLeave } from "../checkout/checkout.ts";
import { setPlayerHp, withLog } from "../combat/combat.ts";
import {
  disturbAction,
  enemyRounds,
  tickPlayer,
} from "../condition/condition.ts";
import { labelItem } from "../identify/identify.ts";
import { dropItem, pickUp, pickUpHere } from "../item/inventory.ts";
import { useItem } from "../item/use.ts";
import { playerAttack, playerMove } from "../move/move.ts";
import { enterHouse } from "../room/room.ts";
import { collectGold, watchShop } from "../shop/shop.ts";
import { refuseSkill, useSkill } from "../skill/skill.ts";
import { throwItem } from "../throw/throw.ts";
import { searchAround, stepOnTrap } from "../trap/trap.ts";
import { fromUnderfoot, refuseUse, swapItem } from "../underfoot/underfoot.ts";
import { isWhetstone, refuseSharpen, sharpen } from "../wear/wear.ts";
import { descend, FOV_RADIUS, goDown, updateVision } from "./descend.ts";
import { enemiesAct } from "./enemy-turn.ts";
import { newGame } from "./start.ts";

const REGEN_INTERVAL = 10;
/** 落とし穴に落ちたときのダメージ */
const PIT_DAMAGE = 3;

/** 自然回復（満腹度があるときだけ）か、空腹で体力が減る */
const nextHp = (
  player: { hp: number; maxHp: number },
  turn: number,
  starving: boolean,
): number => {
  if (player.hp <= 0) return player.hp;
  if (starving) return player.hp - 1;
  const regen = turn % REGEN_INTERVAL === 0;
  return regen ? Math.min(player.maxHp, player.hp + 1) : player.hp;
};

/** 敵の手番、満腹度、自然回復、死亡判定 */
const endTurn = (before: GameState, rng: Rng): GameState => {
  const state = watchShop(before);
  const visible = computeFov(state.map, state.player.pos, FOV_RADIUS);
  const armor = equipmentBonus(state.inventory, state.equipment).def;
  let acted = state;
  for (let r = enemyRounds(state); r > 0 && acted.player.hp > 0; r--)
    acted = enemiesAct(acted, { rng, visible, armor });
  const turn = state.turn + 1;
  const hunger = digest(state.fullness, turn);
  const hp = nextHp(acted.player, turn, hunger.starving);
  const lines = hunger.message ? [hunger.message] : [];
  if (hp <= 0) lines.push(`地下 ${state.depth} 階で力尽きた……`);
  return updateVision(
    tickPlayer({
      ...setPlayerHp(acted, hp),
      rngState: rng.state(),
      turn,
      fullness: hunger.fullness,
      log: withLog(acted.log, ...lines),
      status: hp <= 0 ? "dead" : "playing",
    }),
  );
};

/** 歩いたあと。お金を拾い、モンスターハウスに入れば敵が起き、罠を踏み、落とし穴なら次の階へ落ちる（最下階には罠がない） */
const afterMove = (state: GameState, rng: Rng): GameState => {
  const trapped = stepOnTrap(enterHouse(collectGold(state)), rng);
  if (!trapped.fell) return endTurn(trapped.state, rng);
  return goDown(trapped.state, rng, {
    hpChange: -PIT_DAMAGE,
    line: "地下 {depth} 階に落ちた。",
  });
};

/**
 * dir の方向へ歩くか殴る。壁に阻まれたら向きだけ変えて手番を使わないが、
 * 混乱してよろけた（stumble）ときは手番を使う（同じ乱数で同じ向きに転び続けないように）
 */
const walk = (
  state: GameState,
  rng: Rng,
  how: { dir: Dir; stumble: boolean },
): GameState => {
  const asked = !how.stumble && promptLeave(state, how.dir);
  if (asked) return asked;
  const moved = playerMove(state, rng, how.dir);
  return moved.acted || how.stumble ? afterMove(moved.state, rng) : moved.state;
};

/** 店主の確認に答える。払うか払わずに出ると決めたら、そのまま風呂敷の外へ歩く */
const answer = (state: GameState, choice: ShopAnswer): GameState => {
  const answered = answerPrompt(state, choice);
  if (!answered.dir) return answered.state;
  const rng = createRng(state.rngState);
  const moved = playerMove(answered.state, rng, answered.dir);
  return moved.acted ? afterMove(moved.state, rng) : moved.state;
};

/** 持ち物を使う行動。手番を使わなかった（持っていない・置けない）ときは undefined */
const ITEM_ACTIONS = {
  use: fromUnderfoot(useItem),
  throw: fromUnderfoot(throwItem),
  drop: (state: GameState, _rng: Rng, id: number) => dropItem(state, id),
  swap: (state: GameState, _rng: Rng, id: number) => swapItem(state, id),
} as const;

type ItemAction = Extract<Action, { type: keyof typeof ITEM_ACTIONS }>;

/** 砥石で研ぐ。研げなければ理由を記録に出し、手番を使わない */
const whet = (state: GameState, rng: Rng, whetstone: Item): GameState => {
  const refusal = refuseSharpen(state);
  if (refusal) return { ...state, log: withLog(state.log, refusal) };
  return sharpen(state, whetstone, (s) => endTurn(s, rng));
};

/**
 * 持ち物（か足元の道具）を使う・投げる、持ち物を置く・足元と交換する。砥石を使うと何手もかけて研ぐ。
 * 払っていない物は置くか交換することしかできない
 */
const itemAction = (
  state: GameState,
  rng: Rng,
  action: ItemAction,
): GameState => {
  const refusal =
    (action.type === "use" || action.type === "throw") &&
    refuseUse(state, action);
  if (refusal) return { ...state, log: withLog(state.log, refusal) };
  const whetstone = state.inventory.find((i) => i.id === action.item);
  if (action.type === "use" && whetstone && isWhetstone(whetstone))
    return whet(state, rng, whetstone);
  const acted = ITEM_ACTIONS[action.type](state, rng, action.item);
  return acted ? endTurn(acted, rng) : state;
};

/** その場で 1 ターン使う。待つ・周りの罠を探す・足元の道具を拾う（拾えなければ手番を使わない） */
const standStill = (
  state: GameState,
  rng: Rng,
  type: "wait" | "search" | "pickup",
): GameState => {
  if (type === "wait") return endTurn(state, rng);
  if (type === "search") return endTurn(searchAround(state), rng);
  const picked = pickUpHere(state);
  return picked ? endTurn(picked, rng) : pickUp(state);
};

/** 技を使う。使えなければ理由を記録に出し、手番を使わない */
const cast = (state: GameState, rng: Rng, kind: SkillKind): GameState => {
  const refusal = refuseSkill(state, kind);
  if (refusal) return { ...state, log: withLog(state.log, refusal) };
  return endTurn(useSkill(state, kind), rng);
};

type FreeAction = Extract<Action, { type: "face" | "label" }>;

/** 向きを変える・名前を付けるのは手番を使わない */
const isFree = (action: Action): action is FreeAction =>
  action.type === "face" || action.type === "label";

const freeAction = (state: GameState, action: FreeAction): GameState =>
  action.type === "face"
    ? { ...state, facing: action.dir }
    : (labelItem(state, action.item, action.text) ?? state);

/** 1 手進めた状態。起きたことは state.events にたまっている */
const advance = (
  state: GameState,
  action: Exclude<Action, { type: "answer" }>,
): GameState => {
  if (isFree(action)) return freeAction(state, action);
  const rng = createRng(state.rngState);
  const disturbed = disturbAction(state, rng, action);
  switch (disturbed.type) {
    case "descend":
      return descend(state, rng) ?? state;
    case "attack":
      return endTurn(
        playerAttack(state, rng, disturbed.dir ?? state.facing),
        rng,
      );
    case "move":
      return walk(state, rng, {
        dir: disturbed.dir,
        stumble: disturbed !== action,
      });
    case "skill":
      return cast(state, rng, disturbed.skill);
    default:
      return "item" in disturbed
        ? itemAction(state, rng, disturbed)
        : standStill(state, rng, disturbed.type);
  }
};

/** 店主の確認に答える。答えずにほかの行動をしたら、確認は取り下げてその行動をする */
const respond = (state: GameState, action: Action): GameState => {
  if (action.type === "answer") return answer(state, action.choice);
  if (!state.prompt) return advance(state, action);
  const { prompt: _dropped, ...rest } = state;
  return advance(rest, action);
};

/** 1 手の結果。次の状態と、その手で起きたこと（起きた順） */
export type StepResult = {
  readonly state: GameState;
  readonly events: readonly GameEvent[];
};

/**
 * 1 手進める（reducer）。向きを変える・壁に向かって歩くといった手番を使わない行動は、
 * 向きだけ変えてターンを進めない。冒険が終わっていれば同じ状態を返す。
 * 敵の手番・罠・空腹もこの 1 手の中で進み、その手で起きたことを events に並べて返す
 */
export const step = (state: GameState, action: Action): StepResult => {
  if (state.status !== "playing") return { state, events: [] };
  // step の外では events は空。何も起きなければ同じ状態をそのまま返す
  const start = state.events.length ? { ...state, events: [] } : state;
  // 最下階でボスを倒した手で、冒険をやり遂げる
  const next = settleLair(respond(start, action));
  if (!next.events.length) return { state: next, events: [] };
  return { state: { ...next, events: [] }, events: next.events };
};

/** 同じシード・職業・ダンジョンと同じ行動列なら必ず同じ結果になる */
export const replay = (
  seed: number,
  actions: readonly Action[],
  start: { job?: Job; dungeon?: Dungeon; loadout?: Loadout } = {},
): GameState =>
  actions.reduce(
    (state, action) => step(state, action).state,
    newGame(seed, start.job, start.dungeon, start.loadout),
  );
