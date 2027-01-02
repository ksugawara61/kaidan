import type { GameState, LastStep } from "@kaidan/core";
import { Asset } from "expo-asset";
import { transformSharpen } from "./transform";

/**
 * プレイヤー・敵・床に置く物の絵（scripts/{hero,enemy,item}-sprites.mjs で作る自作のドット絵）。
 * プレイヤーと敵は待機・歩き・攻撃のコマを並べている
 */
const HERO = require("../../../../../assets/sprites/hero.png");
const ENEMIES = require("../../../../../assets/sprites/enemies.png");
/** ボスの絵（scripts/boss-sprites.mjs で作る。1 コマ 64px） */
const BOSSES = require("../../../../../assets/sprites/bosses.png");
const ITEMS = require("../../../../../assets/sprites/items.png");
/** ダメージの数字（0〜9 を横に並べた自作のドット絵） */
const DIGITS = require("../../../../../assets/sprites/digits.png");
/** 壁と床の石の質感（色と凹凸。scripts/terrain-textures.mjs で作る自作の画像） */
const STONE = require("../../../../../assets/terrain/stone.png");
const STONE_NORMAL = require("../../../../../assets/terrain/stone-normal.png");
/** 店の風呂敷（scripts/furoshiki-texture.mjs で作る自作の画像） */
const FUROSHIKI = require("../../../../../assets/terrain/furoshiki.png");

/** 盤面（three.js）が読む画像の URI */
const TEXTURES = {
  hero: Asset.fromModule(HERO).uri,
  enemies: Asset.fromModule(ENEMIES).uri,
  bosses: Asset.fromModule(BOSSES).uri,
  items: Asset.fromModule(ITEMS).uri,
  digits: Asset.fromModule(DIGITS).uri,
  stone: Asset.fromModule(STONE).uri,
  stoneNormal: Asset.fromModule(STONE_NORMAL).uri,
  furoshiki: Asset.fromModule(FUROSHIKI).uri,
};

/**
 * 今の状態と、演出（踏み込み・被弾の数字・飛ぶ矢）を組み立てるための最後の 1 手。
 * area は盤面に使える領域（px）
 */
export type Params = {
  state: GameState;
  last: LastStep | undefined;
  area: { width: number; height: number };
  /** ボス階に着いたときの登場シーンを流している */
  intro: boolean;
  /** 見せているコマの通し番号。変わるたびに演出を最初から流す（なければターン） */
  beat?: number | undefined;
};

/** 盤面を描く大きさと、盤面が読む画像を返す。状態はそのまま盤面の中へ渡す */
export const useService = ({ state, last, area, intro, beat }: Params) => ({
  style: { width: area.width, height: area.height },
  textures: TEXTURES,
  game: { state, last, intro, beat: beat ?? state.turn },
  /** 研いでいる途中は、何手目か（研いでいる 3 / 5）をプレイヤーの頭の上に出す */
  sharpen: transformSharpen(last),
});
