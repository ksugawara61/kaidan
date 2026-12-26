import type {
  Actor,
  EnemyKind,
  GameState,
  ItemKind,
  ItemLook,
  Pos,
  Tile,
} from "@kaidan/core";
import { transformSprite } from "../transform";

/** Tiny Dungeon の画像（16px のマスが 12 列×11 行） */
const SPRITE_SHEET = { cols: 12, rows: 11 } as const;

/** ダメージの数字の画像（0〜9 が 1 行に並ぶ） */
const DIGIT_COLS = 10;

/** 斜め上から見下ろすカメラ。HD-2D 風に、やや浅めの角度で奥行きを見せる */
/** 床の箱の上面の高さ。キャラクター・道具はこの上に立てる */
const FLOOR_HEIGHT = 0.08;

const CAMERA = { pitch: (65 * Math.PI) / 180, distance: 16 } as const;

/** 絵の並んだ画像の、どの絵を貼るかを UV のずらしと倍率にする（three の Texture の offset・repeat） */
export type UvView = {
  offsetX: number;
  offsetY: number;
  repeatX: number;
  repeatY: number;
};

/** HD-2D 風の 3D 盤面。座標はマス単位で、マップの x を 3D の x、y を 3D の z に置く */
export type SceneView = {
  /** 3D を描く領域（px） */
  width: number;
  height: number;
  /** マップのマスの数。マスの箱はこの数だけ用意して使い回す */
  capacity: number;
  /** 探索済みのマス。lit は今見えているか */
  tiles: { x: number; y: number; tile: Tile; lit: boolean }[];
  /** 探索済みのマスに落ちている道具 */
  items: { key: string; x: number; y: number; uv: UvView }[];
  /** 見えている敵とプレイヤー。uv は Tiny Dungeon の画像のどの絵を貼るか */
  actors: { key: string; x: number; y: number; uv: UvView }[];
  /** カメラが追うマス（プレイヤーの位置） */
  focus: Pos;
  /** カメラの見下ろす角度（ラジアン）と注視点からの距離（マス）。キャラクターの板もこの角度でカメラに向ける */
  camera: { pitch: number; distance: number };
  /** 床の上面の高さ */
  floor: number;
};

/** 攻撃した側（actor）が相手のほうへ踏み込む向き */
export type LungeView = { actor: string; dx: number; dy: number };
export type LungesView = LungeView[];

/** 被弾したキャラクター（key）の上に出す数字。1 桁ずつ、中央からの横のずれ（桁の幅を 1 とする）を持つ */
export type HitView = {
  key: string;
  x: number;
  y: number;
  /** 被弾したのがプレイヤーか（数字の色を変える） */
  player: boolean;
  digits: { key: string; uv: UvView; x: number }[];
};

/** 倒れて消える敵の絵 */
export type FallenView = { key: string; x: number; y: number; uv: UvView };

/** プレイヤーの攻撃から出る演出 */
export type AttacksView = {
  lunges: LungeView[];
  hits: HitView[];
  fallen: FallenView[];
};

/**
 * 1 手の前後の状態の差から組み立てる演出。nonce（ターン）が変わるたびに 1 回だけ再生する。
 * プレイヤーが被弾したら shake で画面を揺らす
 */
export type EffectsView = AttacksView & { nonce: number; shake: boolean };

/** 1 マス分の向き（-1・0・1） */
export type DirectionView = { dx: number; dy: number };

/**
 * 敵・道具の種類か薬・石板の見た目（undefined ならプレイヤー）の絵の UV。
 * three の UV は左下が原点なので、行は下から数え直す
 */
export const transformSpriteUv = (
  kind: EnemyKind | ItemKind | ItemLook | undefined,
): UvView => {
  const index = transformSprite(kind);
  return {
    offsetX: (index % SPRITE_SHEET.cols) / SPRITE_SHEET.cols,
    offsetY:
      1 - (Math.floor(index / SPRITE_SHEET.cols) + 1) / SPRITE_SHEET.rows,
    repeatX: 1 / SPRITE_SHEET.cols,
    repeatY: 1 / SPRITE_SHEET.rows,
  };
};

/** 状態から、探索済みのマスと見えているキャラクターを 3D に並べる形にする */
export const transformScene = (
  game: Pick<
    GameState,
    | "map"
    | "visible"
    | "explored"
    | "player"
    | "enemies"
    | "items"
    | "knowledge"
  >,
  area: { width: number; height: number },
): SceneView => {
  const { map, visible, explored } = game;
  const tiles: SceneView["tiles"] = [];
  map.tiles.forEach((tile, i) => {
    if (!explored[i]) return;
    tiles.push({
      x: i % map.width,
      y: Math.floor(i / map.width),
      tile,
      lit: visible[i] ?? false,
    });
  });
  const enemies = game.enemies
    .filter((e) => visible[e.pos.y * map.width + e.pos.x])
    .map((e) => ({
      key: `enemy-${e.id}`,
      ...e.pos,
      uv: transformSpriteUv(e.kind),
    }));
  const player = {
    key: "player",
    ...game.player.pos,
    uv: transformSpriteUv(undefined),
  };
  return {
    ...area,
    capacity: map.width * map.height,
    tiles,
    items: game.items
      .filter((f) => explored[f.pos.y * map.width + f.pos.x])
      .map((f) => ({
        key: `item-${f.item.id}`,
        ...f.pos,
        // 薬・石板は冒険ごとの見た目で描く（種類が分かる絵にしない）
        uv: transformSpriteUv(
          game.knowledge.appearances[f.item.kind]?.look ?? f.item.kind,
        ),
      })),
    actors: [...enemies, player],
    focus: game.player.pos,
    camera: CAMERA,
    floor: FLOOR_HEIGHT,
  };
};

/** 被弾したキャラクターの上に出す数字を、1 桁ずつの絵に分ける */
export const transformHit = (
  actor: Pick<Actor, "id" | "pos">,
  options: { amount: number; player: boolean },
): HitView => {
  const digits = String(Math.max(0, Math.round(options.amount))).split("");
  return {
    key: options.player ? "player" : `enemy-${actor.id}`,
    ...actor.pos,
    player: options.player,
    digits: digits.map((d, i) => ({
      key: `${i}:${d}`,
      uv: {
        offsetX: Number(d) / DIGIT_COLS,
        offsetY: 0,
        repeatX: 1 / DIGIT_COLS,
        repeatY: 1,
      },
      x: i - (digits.length - 1) / 2,
    })),
  };
};

/** from から to への 1 マス分の向き */
export const transformToward = (from: Pos, to: Pos): DirectionView => ({
  dx: Math.sign(to.x - from.x),
  dy: Math.sign(to.y - from.y),
});

/** プレイヤーの攻撃。体力が減った敵ごとに、踏み込み・数字と、倒れたなら消える絵を出す */
export const transformPlayerAttacks = (
  next: Pick<GameState, "player" | "enemies">,
  previous: Pick<GameState, "enemies">,
): AttacksView => {
  const effects: AttacksView = { lunges: [], hits: [], fallen: [] };
  for (const before of previous.enemies) {
    const after = next.enemies.find((e) => e.id === before.id);
    const amount = before.hp - (after?.hp ?? 0);
    if (amount <= 0) continue;
    const dir = transformToward(next.player.pos, before.pos);
    effects.lunges.push({ actor: "player", ...dir });
    effects.hits.push(transformHit(before, { amount, player: false }));
    if (!after)
      effects.fallen.push({
        key: `enemy-${before.id}`,
        ...before.pos,
        uv: transformSpriteUv(before.kind),
      });
  }
  return effects;
};

/** プレイヤーを殴った敵の踏み込み。隣にいて、この手で動かなかった敵が殴ったとみなす */
export const transformCounterLunges = (
  next: Pick<GameState, "player" | "enemies">,
  previous: Pick<GameState, "enemies">,
): LungesView => {
  const p = next.player.pos;
  return next.enemies
    .filter((e) => {
      const adjacent =
        Math.max(Math.abs(e.pos.x - p.x), Math.abs(e.pos.y - p.y)) === 1;
      const stayed = previous.enemies.some(
        (b) => b.id === e.id && b.pos.x === e.pos.x && b.pos.y === e.pos.y,
      );
      return adjacent && stayed;
    })
    .map((e) => ({ actor: `enemy-${e.id}`, ...transformToward(e.pos, p) }));
};

/**
 * 1 手前の状態と今の状態の差から演出を組み立てる。core は状態しか返さないので、
 * 体力の減り方から誰が誰を殴ったかを推し量る。階が変わった直後や前の状態がないときは何も出さない
 */
export const transformEffects = (
  next: Pick<GameState, "turn" | "depth" | "player" | "enemies">,
  previous: Pick<GameState, "depth" | "player" | "enemies"> | undefined,
): EffectsView => {
  const nonce = next.turn;
  if (!previous || previous.depth !== next.depth)
    return { nonce, lunges: [], hits: [], fallen: [], shake: false };
  const attacks = transformPlayerAttacks(next, previous);
  const taken = previous.player.hp - next.player.hp;
  if (taken <= 0) return { nonce, ...attacks, shake: false };
  return {
    nonce,
    lunges: [...attacks.lunges, ...transformCounterLunges(next, previous)],
    hits: [
      ...attacks.hits,
      transformHit(next.player, { amount: taken, player: true }),
    ],
    fallen: attacks.fallen,
    shake: true,
  };
};
