import type { Action, Actor, GameState, Item, Pos } from "@kaidan/core";
import { transformSpriteUv } from "../transform";
import type { SceneView, UvView } from "./transform";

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
  digits: { key: string; uv: UvView; x: number }[];
};

/** 倒れて消える敵の絵 */
export type FallenView = SceneView["actors"][number];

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
};

/** 演出を組み立てるのに使う、1 手前の状態 */
type EffectsBefore = Pick<
  GameState,
  "depth" | "player" | "enemies" | "map" | "facing" | "inventory" | "knowledge"
>;

/** 1 マス分の向き（-1・0・1） */
export type DirectionView = { dx: number; dy: number };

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
  next: Pick<GameState, "turn" | "depth" | "player" | "enemies">,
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
    };
  const attacks = transformPlayerAttacks(next, previous);
  const projectiles = transformProjectiles(previous, action);
  const taken = previous.player.hp - next.player.hp;
  if (taken <= 0) return { nonce, ...attacks, projectiles, shake: false };
  return {
    nonce,
    projectiles,
    lunges: [...attacks.lunges, ...transformCounterLunges(next, previous)],
    hits: [
      ...attacks.hits,
      transformHit(next.player, { amount: taken, player: true }),
    ],
    fallen: attacks.fallen,
    shake: true,
  };
};

/** 矢・投げた物・杖の魔法が飛ぶ線。uv がなければ杖の魔法（光の玉）で描く */
export type ProjectileView = {
  key: string;
  from: Pos;
  to: Pos;
  uv: UvView | undefined;
  /** 絵を画面の上で回す角度（ラジアン、反時計回り） */
  angle: number;
};

/** 投げた物・杖が届くマス数（core の THROW_RANGE と同じ） */
const RANGE = 10;

/** from から dir の方向へ、壁の手前か最初の敵のマスまで進んだマス */
export const transformFlight = (
  state: Pick<GameState, "map" | "enemies">,
  from: Pos,
  dir: DirectionView,
): Pos => {
  let pos = from;
  for (let n = 0; n < RANGE; n++) {
    const next = { x: pos.x + dir.dx, y: pos.y + dir.dy };
    const tile = state.map.tiles[next.y * state.map.width + next.x];
    if (tile === undefined || tile === "wall") return pos;
    pos = next;
    if (state.enemies.some((e) => e.pos.x === pos.x && e.pos.y === pos.y))
      return pos;
  }
  return pos;
};

/** 向きの名前を 1 マス分の向きにする */
export const transformFacing = (
  facing: GameState["facing"],
): DirectionView => ({
  dx: facing.includes("left") ? -1 : facing.includes("right") ? 1 : 0,
  dy: facing.includes("up") ? -1 : facing.includes("down") ? 1 : 0,
});

/** 矢・投げた物・杖の魔法が飛ぶ線の並び */
export type ProjectilesView = ProjectileView[];

/** 投げた物の絵。薬・石板・杖は冒険ごとの見た目で描く */
export const transformThrownUv = (
  knowledge: GameState["knowledge"],
  item: Item,
): UvView =>
  transformSpriteUv(knowledge.appearances[item.kind]?.look ?? item.kind);

/** この手で飛ばした物（投げた物・撃った矢・振った杖）。飛ばしていなければ undefined */
export const transformLaunched = (
  previous: Pick<GameState, "inventory">,
  action: Action | undefined,
): Item | undefined => {
  if (action?.type !== "throw" && action?.type !== "use") return undefined;
  const item = previous.inventory.find((i) => i.id === action.item);
  if (action.type === "throw") return item;
  // 使う手で飛ぶのは、矢を撃つか杖を振るときだけ
  const flies = item?.kind === "arrow" || item?.kind.startsWith("staff-");
  return flies ? item : undefined;
};

/** この手で投げた物・撃った矢・振った杖が飛ぶ線。どれでもなければ空 */
export const transformProjectiles = (
  previous: EffectsBefore,
  action: Action | undefined,
): ProjectilesView => {
  const item = transformLaunched(previous, action);
  if (!item) return [];
  const dir = transformFacing(previous.facing);
  const from = previous.player.pos;
  const to = transformFlight(previous, from, dir);
  const zap = action?.type === "use" && item.kind.startsWith("staff-");
  // 矢の絵は上向きなので、飛ぶ向きに回す
  const angle = item.kind === "arrow" ? -Math.atan2(dir.dx, -dir.dy) : 0;
  const uv = zap ? undefined : transformThrownUv(previous.knowledge, item);
  return [{ key: `projectile-${item.id}`, from, to, uv, angle }];
};
