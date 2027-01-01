import type {
  Actor,
  Condition,
  Dir,
  Enemy,
  EnemyKind,
  GameState,
  Job,
  LastStep,
  Pos,
} from "@kaidan/core";
import {
  type SpriteUvView,
  transformSpriteUv,
} from "@/shared/features/sprite/transform";
import {
  transformAimAt,
  transformEnemyFacing,
  transformEnemyPlace,
  transformEnemySeen,
} from "./sub-features/actor/transform";
import {
  type EffectsView,
  transformEffects,
} from "./sub-features/effects/transform";

/** 床の箱の上面の高さ。キャラクター・道具はこの上に立てる */
const FLOOR_HEIGHT = 0.08;

/** 斜め上から見下ろすカメラ。HD-2D 風に、やや浅めの角度で奥行きを見せる */
const CAMERA = { pitch: (65 * Math.PI) / 180, distance: 16 } as const;

/**
 * 向きの印を床に置く角度（ラジアン、右が 0 で反時計回り）。
 * マップの y は下が正、3D では奥（上）を向くほど角度が増える
 */
const FACING_ANGLES: Readonly<Record<Dir, number>> = {
  right: 0,
  "up-right": Math.PI / 4,
  up: Math.PI / 2,
  "up-left": (3 * Math.PI) / 4,
  left: Math.PI,
  "down-left": (-3 * Math.PI) / 4,
  down: -Math.PI / 2,
  "down-right": -Math.PI / 4,
};

/**
 * プレイヤー・敵の絵の 1 段に並ぶコマ（左から待機 2・歩き 4・攻撃 2）。
 * プレイヤーの絵（hero.png）は向きごとに段を分け、敵の絵（enemies.png）は種類ごとに段を分ける
 */
const FRAME_COLS = {
  idle: [0, 1],
  walk: [2, 3, 4, 5],
  attack: [6, 7],
} as const;

/** 状態異常ごとのキャラクターの色（絵に掛け合わせる）。いくつもかかっていれば先に書いたもの */
const CONDITION_TINTS: readonly (readonly [Condition, string])[] = [
  ["sleep", "#7f8cff"],
  ["confused", "#ffe066"],
  ["sealed", "#c084fc"],
  ["slow", "#9aa0a6"],
  ["fast", "#ff9a8a"],
];

/** キャラクターの絵に掛け合わせる色。状態異常がなければ白（そのまま） */
export const transformTint = (actor: Pick<Actor, "conditions">): string =>
  CONDITION_TINTS.find(([c]) => (actor.conditions?.[c] ?? 0) > 0)?.[1] ??
  "#ffffff";

/**
 * 動きのあるキャラクターの絵。sheet はどの画像の絵か、idle・walk・attack は待機・歩き・攻撃の各コマの UV
 */
export type FramesView = {
  sheet: SpriteUvView["sheet"];
  idle: SpriteUvView[];
  walk: SpriteUvView[];
  attack: SpriteUvView[];
};

/**
 * プレイヤー（kind が undefined）か敵の、row 段目の待機・歩き・攻撃の各コマ。
 * flip なら左右反転して貼る（右向きに描いた絵を左へ向ける）
 */
export const transformActorFrames = (
  kind: EnemyKind | undefined,
  options: { row: number; flip: boolean },
): FramesView => {
  const first = transformSpriteUv(kind);
  const uv = (col: number): SpriteUvView => ({
    ...first,
    offsetX: first.offsetX + (col + (options.flip ? 1 : 0)) * first.repeatX,
    offsetY: first.offsetY - options.row * first.repeatY,
    repeatX: options.flip ? -first.repeatX : first.repeatX,
  });
  return {
    sheet: first.sheet,
    idle: FRAME_COLS.idle.map(uv),
    walk: FRAME_COLS.walk.map(uv),
    attack: FRAME_COLS.attack.map(uv),
  };
};

/** プレイヤーの絵（hero.png）で、職業ごとの 4 段（下・上・右・左）が何段目から始まるか */
const JOB_ROWS: Readonly<Record<Job, number>> = {
  swordsman: 0,
  warrior: 4,
  mage: 8,
  priest: 12,
};

/**
 * 職業 job のプレイヤーが向き facing を向いているときの各コマ。絵は職業ごとに下・上・右・左の 4 段で、
 * 斜めは左右の横向きで描く（武器を振る向きがはっきり見える。正確な向きは足元の三角で示す）
 */
export const transformHeroFrames = (facing: Dir, job: Job): FramesView =>
  transformActorFrames(undefined, {
    // 斜め（up-right など）は後ろの語で左右の段になる
    row:
      JOB_ROWS[job] +
      ["down", "up", "right", "left"].findIndex((d) => facing.endsWith(d)),
    flip: false,
  });

/** 敵の各コマ。絵の向き（横・正面・背面と左右反転）は、look（ふつうはプレイヤー）との位置で決める */
export const transformEnemyFrames = (
  enemy: Pick<Enemy, "kind" | "pos">,
  look: Pick<Actor, "pos">,
): FramesView =>
  transformActorFrames(enemy.kind, transformEnemyFacing(enemy, look));

/**
 * HD-2D 風の 3D 盤面に並べる道具・キャラクターとカメラ。座標はマス単位で、マップの x を 3D の x、y を 3D の z に置く。
 * マス（床・壁・階段）は terrain が状態から並べる
 */
export type SceneView = {
  /** 探索済みのマスに落ちている道具 */
  items: FloorThingsView;
  /**
   * 見えている敵とプレイヤー。uv は 1 枚の絵（どの画像のどの絵か）。
   * facing はプレイヤーだけが持つ、足元に置く向きの印の角度。
   * frames があれば uv の代わりにその絵で、待機・歩き・攻撃のコマを切り替えて描く（敵はプレイヤーのほうを向く）。
   * scale は板の大きさの倍率（ボスは 2）
   */
  actors: {
    key: string;
    x: number;
    y: number;
    scale: number;
    uv: SpriteUvView;
    tint: string;
    facing?: number;
    frames?: FramesView;
  }[];
  /** カメラが追うマス（プレイヤーの位置） */
  focus: Pos;
  /** カメラの見下ろす角度（ラジアン）と注視点からの距離（マス）。キャラクターの板もこの角度でカメラに向ける */
  camera: { pitch: number; distance: number };
  /** 床の上面の高さ */
  floor: number;
};

/** 床に置いて描く物（道具・お金・素材・見つかった罠） */
export type FloorThingsView = {
  key: string;
  x: number;
  y: number;
  uv: SpriteUvView;
}[];

/**
 * 探索済みのマスの床の物。見つかった罠と床のお金・素材は床の道具と同じように描く。
 * 薬・石板・杖は冒険ごとの見た目で描く
 */
export const transformFloorItems = (
  game: Pick<GameState, "map" | "explored" | "items" | "knowledge"> &
    Pick<GameState, "traps" | "goldPiles" | "materialPiles">,
): FloorThingsView => {
  const { map, explored } = game;
  return [
    ...game.traps
      .filter((t) => t.found)
      .map((t, i) => ({ key: `trap-${i}`, pos: t.pos, look: t.kind })),
    ...[...game.goldPiles, ...game.materialPiles].map((p) => ({
      key: `${"kind" in p ? "material" : "gold"}-${p.pos.x}-${p.pos.y}`,
      pos: p.pos,
      look: "kind" in p ? p.kind : p,
    })),
    ...game.items.map((f) => ({
      key: `item-${f.item.id}`,
      pos: f.pos,
      look: game.knowledge.appearances[f.item.kind]?.look ?? f.item.kind,
    })),
  ]
    .filter((t) => explored[t.pos.y * map.width + t.pos.x])
    .map((t) => ({ key: t.key, ...t.pos, uv: transformSpriteUv(t.look) }));
};

/** 状態から、探索済みのマスの道具と見えているキャラクターを 3D に並べる形にする。last は最後の 1 手 */
export const transformScene = (
  game: Pick<
    GameState,
    | "map"
    | "visible"
    | "explored"
    | "hero"
    | "enemies"
    | "items"
    | "knowledge"
    | "traps"
    | "goldPiles"
    | "materialPiles"
    | "job"
    | "boss"
  >,
  last?: LastStep,
): SceneView => {
  // ボスは大技の予告中と放った手には、その向きを向く（予告は 1 体のボスだけが持つ）
  const aim = game.boss?.telegraph ?? last?.previous.boss?.telegraph;
  const enemies = game.enemies
    .filter((e) => transformEnemySeen(e, game))
    .map((e) => ({
      key: `enemy-${e.id}`,
      ...transformEnemyPlace(e),
      uv: transformSpriteUv(e.kind),
      tint: transformTint(e),
      frames: transformEnemyFrames(
        e,
        aim && transformEnemyPlace(e).scale > 1
          ? { pos: transformAimAt(e, aim.dir) }
          : game.hero.player,
      ),
    }));
  const player = {
    key: "player",
    ...game.hero.player.pos,
    scale: 1,
    uv: transformSpriteUv(undefined),
    tint: transformTint(game.hero.player),
    facing: FACING_ANGLES[game.hero.facing],
    frames: transformHeroFrames(game.hero.facing, game.job),
  };
  return {
    items: transformFloorItems(game),
    actors: [...enemies, player],
    focus: game.hero.player.pos,
    camera: CAMERA,
    floor: FLOOR_HEIGHT,
  };
};

/** 盤面の中身（道具・キャラクター・カメラ）と、最後の 1 手で起きたことから組み立てた演出 */
export type StageView = { scene: SceneView; effects: EffectsView };

/** 今の状態を盤面に並べ、最後の 1 手（last）から演出を組み立てる */
export const transformStage = (
  game: GameState,
  last: LastStep | undefined,
): StageView => ({
  scene: transformScene(game, last),
  effects: transformEffects(game, last),
});
