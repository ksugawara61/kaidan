import type { Action, GameState, Item, Pos } from "@kaidan/core";
import {
  type SpriteUvView,
  transformSpriteUv,
} from "@/shared/features/sprite/transform";

/** 1 マス分の向き（-1・0・1） */
export type DirectionView = { dx: number; dy: number };

/** 矢・投げた物・杖の魔法が飛ぶ線。uv がなければ杖の魔法（光の玉）で描く */
export type ProjectileView = {
  key: string;
  from: Pos;
  to: Pos;
  uv: SpriteUvView | undefined;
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
): SpriteUvView =>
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

/** 向いている方向へ飛ぶ技（火の玉・吹き飛ばし・眠り）。雷・祈るは飛ばない */
const AIMED_SKILLS: readonly string[] = ["fireball", "gust", "lull"];

/** この手で投げた物・撃った矢・振った杖・唱えた技が飛ぶ線。どれでもなければ空 */
export const transformProjectiles = (
  previous: Pick<
    GameState,
    "player" | "enemies" | "map" | "facing" | "inventory" | "knowledge"
  >,
  action: Action | undefined,
): ProjectilesView => {
  const dir = transformFacing(previous.facing);
  const from = previous.player.pos;
  const to = transformFlight(previous, from, dir);
  // 技は杖と同じ光の玉で飛ぶ
  if (action?.type === "skill" && AIMED_SKILLS.includes(action.skill))
    return [
      { key: `skill-${action.skill}`, from, to, uv: undefined, angle: 0 },
    ];
  const item = transformLaunched(previous, action);
  if (!item) return [];
  const zap = action?.type === "use" && item.kind.startsWith("staff-");
  // 矢の絵は上向きなので、飛ぶ向きに回す
  const angle = item.kind === "arrow" ? -Math.atan2(dir.dx, -dir.dy) : 0;
  const uv = zap ? undefined : transformThrownUv(previous.knowledge, item);
  return [{ key: `projectile-${item.id}`, from, to, uv, angle }];
};
