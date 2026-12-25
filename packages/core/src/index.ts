/**
 * ゲームのロジックの入口。描画や端末の API には依存しない純粋な TS で、
 * アプリはここから import する。値の再 export は file-contract が報告するので、
 * `export const a = aOf` の形で公開する。
 */
import { ENEMY_STATS as ENEMY_STATS_OF } from "./domain/enemy/enemies.ts";
import { index as indexOf, tileAt as tileAtOf } from "./domain/grid/grid.ts";
import { xpToNext as xpToNextOf } from "./domain/level/level.ts";
import {
  deserialize as deserializeOf,
  serialize as serializeOf,
} from "./domain/save/save.ts";
import {
  FOV_RADIUS as FOV_RADIUS_OF,
  GOAL_DEPTH as GOAL_DEPTH_OF,
  newGame as newGameOf,
  replay as replayOf,
  step as stepOf,
} from "./rules/turn/game.ts";

/** シードから新しいゲームを始める */
export const newGame = newGameOf;

/** 状態と行動から次の状態を返す */
export const step = stepOf;

/** シードと行動列から状態を再現する */
export const replay = replayOf;

export const serialize = serializeOf;

export const deserialize = deserializeOf;

export const tileAt = tileAtOf;

/** 座標を map.tiles・visible・explored の添字にする */
export const tileIndex = indexOf;

export const ENEMY_STATS = ENEMY_STATS_OF;

/** そのレベルから次のレベルに上がるのに要る経験値 */
export const xpToNext = xpToNextOf;

export const FOV_RADIUS = FOV_RADIUS_OF;

/** この階の階段を降りると冒険をやり遂げる */
export const GOAL_DEPTH = GOAL_DEPTH_OF;

export type {
  Action,
  Actor,
  Dir,
  Enemy,
  EnemyKind,
  FloorMap,
  GameState,
  Pos,
  Status,
  Tile,
} from "./domain/state/types.ts";
