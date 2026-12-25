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
  bat: 120,
};
const PLAYER_SPRITE = 96;

/** HUD に出す数値とログ */
export type HudView = {
  depth: number;
  /** この階の階段を降りると冒険をやり遂げる */
  goalDepth: number;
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

/**
 * 状態から HUD の数値を取り出す。次のレベルに要る経験値（nextXp）は core の xpToNext で、
 * 目標の階（goalDepth）は core の GOAL_DEPTH を渡す
 */
export const transformHud = (
  game: Pick<GameState, "depth" | "turn" | "player" | "level" | "xp" | "log">,
  options: { nextXp: number; goalDepth: number },
): HudView => ({
  depth: game.depth,
  goalDepth: options.goalDepth,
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

/** 右から時計回りに 45° ずつの向き（画面の y は下が正） */
const SWIPE_DIRS: readonly Dir[] = [
  "right",
  "down-right",
  "down",
  "down-left",
  "left",
  "up-left",
  "up",
  "up-right",
];

/** スワイプの移動量を 8 方向に丸める（45° ずつの扇形）。短すぎるときは undefined */
export const transformSwipe = (
  event: Pick<PanGestureHandlerEventPayload, "translationX" | "translationY">,
): Dir | undefined => {
  const { translationX: dx, translationY: dy } = event;
  if (Math.hypot(dx, dy) < SWIPE_THRESHOLD) return undefined;
  const sector = Math.round(Math.atan2(dy, dx) / (Math.PI / 4));
  return SWIPE_DIRS[(sector + 8) % 8];
};

/** キャラクターの絵が Tiny Dungeon の何番目のマスか。敵の種類で引き、undefined ならプレイヤー */
export const transformActorSprite = (kind: EnemyKind | undefined): number =>
  kind ? ENEMY_SPRITES[kind] : PLAYER_SPRITE;
