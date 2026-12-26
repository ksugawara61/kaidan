import type { Action, Actor, GameState, Pos } from "@kaidan/core";
import {
  type SpriteUvView,
  transformSpriteUv,
} from "@/shared/features/sprite/transform";
import {
  type DirectionView,
  type ProjectileView,
  transformFacing,
  transformProjectiles,
} from "./sub-features/projectile/transform";

/** ダメージの数字の画像（0〜9 が 1 行に並ぶ） */
const DIGIT_COLS = 10;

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
  digits: { key: string; uv: SpriteUvView; x: number }[];
};

/** 倒れて消える敵の絵 */
export type FallenView = {
  key: string;
  x: number;
  y: number;
  uv: SpriteUvView;
  tint: string;
};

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
export type EffectsView = AttacksView & {
  nonce: number;
  shake: boolean;
  projectiles: ProjectileView[];
  /** 空振り。剣を振った先のマス（x, y）と向き。当たったときは出さない */
  swing: SwingView | undefined;
};

/** 空振りした先のマスと、振った向き（-1・0・1） */
export type SwingView = { x: number; y: number; dx: number; dy: number };

/** 演出を組み立てるのに使う、1 手前の状態 */
type EffectsBefore = Pick<
  GameState,
  "depth" | "player" | "enemies" | "map" | "facing" | "inventory" | "knowledge"
>;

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
        sheet: "digits",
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
        tint: "#ffffff",
      });
  }
  return effects;
};

/**
 * 攻撃の手で、誰の体力も減らなかったときの空振り。振った向きは攻撃したあとの向き（混乱でずれた向きも含む）。
 * 怒っていない店主に話しかけた手は空振りにしない
 */
export const transformSwing = (
  next: Pick<GameState, "player" | "facing">,
  previous: Pick<GameState, "enemies">,
  action: Action | undefined,
): SwingView | undefined => {
  if (action?.type !== "attack") return undefined;
  const { dx, dy } = transformFacing(next.facing);
  const x = next.player.pos.x + dx;
  const y = next.player.pos.y + dy;
  const greeted = previous.enemies.some(
    (e) => e.kind === "shopkeeper" && e.pos.x === x && e.pos.y === y,
  );
  return greeted ? undefined : { x, y, dx, dy };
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
 * 体力の減り方から誰が誰を殴ったかを推し量る。矢・杖が飛ぶ線は、この手の行動（action）から引く。階が変わった直後や前の状態がないときは何も出さない
 */
export const transformEffects = (
  next: Pick<GameState, "turn" | "depth" | "player" | "enemies" | "facing">,
  previous: EffectsBefore | undefined,
  action?: Action,
): EffectsView => {
  const nonce = next.turn;
  if (!previous || previous.depth !== next.depth)
    return {
      nonce,
      lunges: [],
      hits: [],
      fallen: [],
      projectiles: [],
      shake: false,
      swing: undefined,
    };
  const hit = transformPlayerAttacks(next, previous);
  // 空振りでも剣を振って踏み込む（当たったときと違い、数字も点滅も出ない）
  const swing = hit.lunges.length
    ? undefined
    : transformSwing(next, previous, action);
  const attacks = swing
    ? { ...hit, lunges: [{ actor: "player", dx: swing.dx, dy: swing.dy }] }
    : hit;
  const projectiles = transformProjectiles(previous, action);
  const taken = previous.player.hp - next.player.hp;
  if (taken <= 0)
    return { nonce, ...attacks, projectiles, swing, shake: false };
  return {
    nonce,
    projectiles,
    swing,
    lunges: [...attacks.lunges, ...transformCounterLunges(next, previous)],
    hits: [
      ...attacks.hits,
      transformHit(next.player, { amount: taken, player: true }),
    ],
    fallen: attacks.fallen,
    shake: true,
  };
};
