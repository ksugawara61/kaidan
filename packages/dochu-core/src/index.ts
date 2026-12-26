/**
 * ゲームのロジックの入口。描画や端末の API には依存しない純粋な TS で、
 * アプリはここから import する。値の再 export は file-contract が報告するので、
 * `export const a = aOf` の形で公開する。
 */
import { NO_INPUT as NO_INPUT_OF } from "./domain/input/input.ts";
import { parseTiled as parseTiledOf } from "./domain/stage/tiled.ts";
import { TUNING as TUNING_OF } from "./domain/tuning/tuning.ts";
import { newGame as newGameOf } from "./rules/game/new-game.ts";
import { step as stepOf } from "./rules/game/step.ts";
import { slashBox as slashBoxOf } from "./rules/player/actions.ts";

export type {
  Box,
  Enemy,
  Facing,
  GameState,
  Input,
  Koban,
  Player,
  Projectile,
  Stage,
  Status,
  TileMap,
} from "./domain/state/types.ts";
export type { TiledMap } from "./domain/stage/tiled.ts";

export const NO_INPUT = NO_INPUT_OF;
export const TUNING = TUNING_OF;
export const parseTiled = parseTiledOf;
export const newGame = newGameOf;
export const step = stepOf;
export const slashBox = slashBoxOf;
