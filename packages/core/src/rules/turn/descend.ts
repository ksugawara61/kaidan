import { freshBoss } from "../../domain/boss/bosses.ts";
import { atLair } from "../../domain/dungeon/dungeons.ts";
import { tileAt } from "../../domain/grid/grid.ts";
import type { Rng } from "../../domain/rng/rng.ts";
import type { GameState } from "../../domain/state/types.ts";
import { computeVision } from "../../systems/fov/vision.ts";
import { buildLair, lairLine } from "../boss/boss.ts";
import { withLog } from "../combat/combat.ts";
import { buildFloor } from "./floor.ts";

/** 敵がプレイヤーに気づいて動き出す距離（見通しが通っていれば、暗い通路でも） */
export const FOV_RADIUS = 8;

type Unseen = Omit<GameState, "visible" | "explored"> & {
  readonly explored?: readonly boolean[];
};

/** 見えるマス（部屋は全体、通路は周り 1 マス）を計算し直し、見えたマスを探索済みに足す */
export const updateVision = (state: Unseen): GameState => {
  const visible = computeVision(state.map, state.rooms, state.hero.player.pos);
  const explored = visible.map((v, i) => v || (state.explored?.[i] ?? false));
  return { ...state, visible, explored };
};

/**
 * 次の階へ移る。階段なら体力を最大の 4 分の 1 回復し、落とし穴なら少し傷つく。
 * line は記録に出す 1 行。次がダンジョンの最下階なら、ボスの眠る大部屋になる
 */
export const goDown = (
  state: GameState,
  rng: Rng,
  how: { hpChange: number; line: string },
): GameState => {
  const { player } = state.hero;
  const depth = state.depth + 1;
  const hp = Math.max(1, Math.min(player.maxHp, player.hp + how.hpChange));
  const lair = atLair({ dungeon: state.dungeon, depth });
  const floor = lair
    ? buildLair(state.dungeon, { ...player, hp }, state.nextId)
    : buildFloor(rng, depth, { ...player, hp }, state.nextId);
  const line = how.line.replace("{depth}", String(depth));
  return updateVision({
    ...state,
    rngState: rng.state(),
    depth,
    turn: state.turn + 1,
    map: floor.map,
    hero: { ...state.hero, player: floor.player },
    enemies: floor.enemies,
    items: floor.items,
    traps: floor.traps,
    rooms: floor.rooms,
    monsterHouse: floor.monsterHouse,
    goldPiles: floor.goldPiles,
    materialPiles: floor.materialPiles,
    shop: floor.shop,
    boss: lair ? freshBoss() : undefined,
    // 前の階の探索済みを持ち越さない
    explored: undefined,
    nextId: floor.nextId,
    log: lair
      ? withLog(state.log, line, lairLine(state.dungeon))
      : withLog(state.log, line),
  });
};

/** 階段の上なら次の階へ。体力を最大の 4 分の 1 回復する（最下階には階段がない） */
export const descend = (state: GameState, rng: Rng): GameState | undefined => {
  const { player } = state.hero;
  if (tileAt(state.map, player.pos) !== "stairs") return undefined;
  return goDown(state, rng, {
    hpChange: Math.floor(player.maxHp / 4),
    line: "地下 {depth} 階に降りた。",
  });
};
