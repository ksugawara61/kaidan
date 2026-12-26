import { conditionNames } from "../../domain/condition/conditions.ts";
import { samePos, tileAt } from "../../domain/grid/grid.ts";
import { INVENTORY_LIMIT } from "../../domain/item/items.ts";
import {
  type ItemSummary,
  summarizeItem,
} from "../../domain/knowledge/knowledge.ts";
import { xpToNext } from "../../domain/level/level.ts";
import type { Dir, GameState, Status } from "../../domain/state/types.ts";
import { armed } from "../combat/combat.ts";
import { GOAL_DEPTH } from "../turn/descend.ts";

/** 画面（HUD・ボタン・持ち物）に出すための、状態から導いた値 */
export type GameSummary = {
  readonly depth: number;
  /** この階の階段を降りると冒険をやり遂げる */
  readonly goalDepth: number;
  readonly turn: number;
  readonly hp: number;
  readonly maxHp: number;
  readonly level: number;
  /** 今のレベルになってからためた経験値と、次のレベルに要る経験値 */
  readonly xp: number;
  readonly nextXp: number;
  /** 装備の上乗せを足した攻撃力・防御力 */
  readonly atk: number;
  readonly def: number;
  readonly fullness: number;
  readonly maxFullness: number;
  /** 持っているお金（ゴールド） */
  readonly gold: number;
  /** プレイヤーにかかっている状態異常の名前 */
  readonly conditions: readonly string[];
  readonly log: readonly string[];
  readonly status: Status;
  readonly facing: Dir;
  readonly onStairs: boolean;
  /** 足元に道具がある（「拾う」の出し分け） */
  readonly underfoot: boolean;
  readonly inventory: readonly ItemSummary[];
  readonly inventoryLimit: number;
};

/** 状態から画面に出す値をまとめる */
export const summarizeGame = (state: GameState): GameSummary => {
  const { player } = state;
  const { atk, def } = armed(state);
  return {
    depth: state.depth,
    goalDepth: GOAL_DEPTH,
    turn: state.turn,
    hp: player.hp,
    maxHp: player.maxHp,
    level: state.level,
    xp: state.xp,
    nextXp: xpToNext(state.level),
    atk,
    def,
    fullness: state.fullness,
    maxFullness: state.maxFullness,
    gold: state.gold,
    conditions: conditionNames(player),
    log: state.log,
    status: state.status,
    facing: state.facing,
    onStairs: tileAt(state.map, player.pos) === "stairs",
    underfoot: state.items.some((f) => samePos(f.pos, player.pos)),
    inventory: state.inventory.map((i) => summarizeItem(i, state)),
    inventoryLimit: INVENTORY_LIMIT,
  };
};
