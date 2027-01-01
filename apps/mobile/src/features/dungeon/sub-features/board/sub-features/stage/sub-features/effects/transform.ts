import type { Actor, GameEvent, GameState, LastStep, Pos } from "@kaidan/core";
import {
  type SpriteUvView,
  transformSpriteUv,
} from "@/shared/features/sprite/transform";
import {
  type DirectionView,
  type ProjectileView,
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

export type HitsView = HitView[];

/** 倒れて消える敵の絵 */
export type FallenView = {
  key: string;
  x: number;
  y: number;
  uv: SpriteUvView;
  tint: string;
};

export type FallenListView = FallenView[];

/**
 * 1 手の演出。nonce（ターン）が変わるたびに 1 回だけ再生する。
 * プレイヤーが被弾したら shake で画面を揺らす
 */
export type EffectsView = {
  lunges: LungeView[];
  hits: HitView[];
  fallen: FallenView[];
  nonce: number;
  shake: boolean;
  projectiles: ProjectileView[];
  /** 空振り。剣を振った先のマス（x, y）と向き。当たったときは出さない */
  swing: SwingView | undefined;
};

/** 空振りした先のマスと、振った向き（-1・0・1） */
export type SwingView = { x: number; y: number; dx: number; dy: number };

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

/** この手の攻撃ごとに、攻撃した側が相手のほうへ踏み込む。同じキャラクターが 2 回殴っても踏み込みは 1 回 */
export const transformLunges = (
  next: Pick<GameState, "hero">,
  events: readonly GameEvent[],
): LungesView => {
  const lunges: LungesView = [];
  for (const e of events) {
    if (e.type !== "attack") continue;
    const actor =
      e.attacker === next.hero.player.id ? "player" : `enemy-${e.attacker}`;
    if (lunges.some((l) => l.actor === actor)) continue;
    lunges.push({ actor, ...transformToward(e.from, e.to) });
  }
  return lunges;
};

/** この手で体力が減ったキャラクターごとに、減った分を合わせた数字を出す */
export const transformHits = (
  next: Pick<GameState, "hero">,
  events: readonly GameEvent[],
): HitsView => {
  const taken = new Map<number, { pos: Pos; amount: number }>();
  for (const e of events) {
    if (e.type !== "damage") continue;
    const sum = taken.get(e.target);
    taken.set(e.target, {
      pos: sum?.pos ?? e.pos,
      amount: (sum?.amount ?? 0) + e.amount,
    });
  }
  return [...taken].map(([id, { pos, amount }]) =>
    transformHit({ id, pos }, { amount, player: id === next.hero.player.id }),
  );
};

/** この手で倒れた敵の、消えていく絵 */
export const transformFallen = (events: readonly GameEvent[]): FallenListView =>
  events.flatMap((e) =>
    e.type === "defeat"
      ? [
          {
            key: `enemy-${e.target}`,
            ...e.pos,
            uv: transformSpriteUv(e.kind),
            tint: "#ffffff",
          },
        ]
      : [],
  );

/** プレイヤーが空を切った手（相手のいない攻撃）なら、振った先のマスと向き */
export const transformSwing = (
  next: Pick<GameState, "hero">,
  events: readonly GameEvent[],
): SwingView | undefined => {
  const air = events.find(
    (e) =>
      e.type === "attack" &&
      e.attacker === next.hero.player.id &&
      e.target === undefined,
  );
  if (air?.type !== "attack") return undefined;
  return { ...air.to, ...transformToward(air.from, air.to) };
};

/**
 * 最後の 1 手（last）で core が返した、起きたこと（events）から演出を組み立てる。
 * 矢・杖が飛ぶ線は、1 手前の状態とその手の行動から引く。階が変わった直後やまだ 1 手も進めていないときは何も出さない
 */
export const transformEffects = (
  next: Pick<GameState, "turn" | "depth" | "hero">,
  last: LastStep | undefined,
): EffectsView => {
  const nonce = next.turn;
  if (!last || last.previous.depth !== next.depth)
    return {
      nonce,
      lunges: [],
      hits: [],
      fallen: [],
      projectiles: [],
      shake: false,
      swing: undefined,
    };
  const { events } = last;
  const hits = transformHits(next, events);
  return {
    nonce,
    lunges: transformLunges(next, events),
    hits,
    fallen: transformFallen(events),
    projectiles: transformProjectiles(last.previous, last.action),
    swing: transformSwing(next, events),
    shake: hits.some((h) => h.player),
  };
};
