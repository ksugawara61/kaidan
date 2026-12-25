import type { Dir, EnemyKind, GameState } from "@kaidan/core";
import type { PanGestureHandlerEventPayload } from "react-native-gesture-handler";

/** これより短いスワイプは移動にしない（指のぶれをタップ扱いにする） */
const SWIPE_THRESHOLD = 24;

/**
 * キャラクターの絵。Kenney「Tiny Dungeon」（CC0）の tilemap_packed.png（16px のマスが 12 列×11 行）の
 * 何番目のマスかを、左上から右へ数えた番号で書く
 */
const ENEMY_SPRITES: Readonly<Record<EnemyKind, number>> = {
  rat: 123,
  goblin: 110,
  orc: 109,
};
const PLAYER_SPRITE = 96;

/** HUD に出す数値とログ */
export type HudView = {
  depth: number;
  turn: number;
  hp: number;
  maxHp: number;
  level: number;
  xp: number;
  nextXp: number;
  atk: number;
  def: number;
  log: readonly string[];
};

/** 状態から HUD の数値を取り出す。次のレベルに要る経験値（nextXp）は core の xpToNext で求めて渡す */
export const transformHud = (
  game: Pick<GameState, "depth" | "turn" | "player" | "level" | "xp" | "log">,
  options: { nextXp: number },
): HudView => ({
  depth: game.depth,
  turn: game.turn,
  hp: game.player.hp,
  maxHp: game.player.maxHp,
  level: game.level,
  xp: game.xp,
  nextXp: options.nextXp,
  atk: game.player.atk,
  def: game.player.def,
  log: game.log,
});

/** スワイプの移動量を 4 方向に丸める。短すぎるときは undefined */
export const transformSwipe = (
  event: Pick<PanGestureHandlerEventPayload, "translationX" | "translationY">,
): Dir | undefined => {
  const { translationX: dx, translationY: dy } = event;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_THRESHOLD) return undefined;
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? "right" : "left";
  return dy > 0 ? "down" : "up";
};

/** キャラクターの絵が Tiny Dungeon の何番目のマスか。敵の種類で引き、undefined ならプレイヤー */
export const transformActorSprite = (kind: EnemyKind | undefined): number =>
  kind ? ENEMY_SPRITES[kind] : PLAYER_SPRITE;
