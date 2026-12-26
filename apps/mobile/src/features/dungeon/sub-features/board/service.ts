import type { Action, GameState } from "@kaidan/core";
import { Asset } from "expo-asset";

/**
 * プレイヤー・敵・床に置く物の絵（scripts/{hero,enemy,item}-sprites.mjs で作る自作のドット絵）。
 * プレイヤーと敵は待機・歩き・攻撃のコマを並べている
 */
const HERO = require("../../../../../assets/sprites/hero.png");
const ENEMIES = require("../../../../../assets/sprites/enemies.png");
const ITEMS = require("../../../../../assets/sprites/items.png");
/** ダメージの数字（0〜9 を横に並べた自作のドット絵） */
const DIGITS = require("../../../../../assets/sprites/digits.png");
/** 壁と床の石の質感（色と凹凸。scripts/terrain-textures.mjs で作る自作の画像） */
const STONE = require("../../../../../assets/terrain/stone.png");
const STONE_NORMAL = require("../../../../../assets/terrain/stone-normal.png");

/** 盤面（three.js）が読む画像の URI */
const TEXTURES = {
  hero: Asset.fromModule(HERO).uri,
  enemies: Asset.fromModule(ENEMIES).uri,
  items: Asset.fromModule(ITEMS).uri,
  digits: Asset.fromModule(DIGITS).uri,
  stone: Asset.fromModule(STONE).uri,
  stoneNormal: Asset.fromModule(STONE_NORMAL).uri,
};

/**
 * 今の状態と、演出（踏み込み・被弾の数字・飛ぶ矢）を組み立てるための 1 手前の状態とその手。
 * area は盤面に使える領域（px）
 */
export type Params = {
  state: GameState;
  previous: GameState | undefined;
  action: Action | undefined;
  area: { width: number; height: number };
};

/** 盤面を描く大きさと、盤面が読む画像を返す。状態はそのまま盤面の中へ渡す */
export const useService = ({ state, previous, action, area }: Params) => ({
  style: { width: area.width, height: area.height },
  textures: TEXTURES,
  game: { state, previous, action },
});
