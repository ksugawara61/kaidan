import { atLair } from "#game/shared/dungeon/index.ts";
import { tileAt } from "#game/shared/grid/index.ts";
import { freshBoss } from "#game/sub-domains/floor/sub-domains/boss/index.ts";
import {
  buildLair,
  lairLine,
} from "#game/sub-domains/floor/sub-domains/boss/rules/index.ts";
import type { Floor, GameState } from "#game/types.ts";
import type { Rng } from "#shared/rng/index.ts";
import { computeVision } from "#systems/fov/vision.ts";
import { withLog } from "../shared/index.ts";
import { buildFloor } from "./floor.ts";

/** 敵がプレイヤーに気づいて動き出す距離（見通しが通っていれば、暗い通路でも） */
export const FOV_RADIUS = 8;

/** 視界をまだ計算していない状態。explored がなければ、まだ何も探索していない階 */
type Unseen = Omit<GameState, "floor"> & {
  readonly floor: Omit<Floor, "visible" | "explored"> & {
    readonly explored?: readonly boolean[];
  };
};

/** 見えるマス（部屋は全体、通路は周り 1 マス）を計算し直し、見えたマスを探索済みに足す */
export const updateVision = (state: Unseen): GameState => {
  const visible = computeVision(
    state.floor.map,
    state.floor.rooms,
    state.hero.player.pos,
  );
  const explored = visible.map(
    (v, i) => v || (state.floor.explored?.[i] ?? false),
  );
  return { ...state, floor: { ...state.floor, visible, explored } };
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
  const {
    player: placed,
    nextId,
    ...built
  } = lair
    ? buildLair(state.dungeon, { ...player, hp }, state.nextId)
    : buildFloor(
        rng,
        depth,
        { ...player, hp },
        { firstId: state.nextId, dungeon: state.dungeon },
      );
  const line = how.line.replace("{depth}", String(depth));
  return updateVision({
    ...state,
    rngState: rng.state(),
    depth,
    turn: state.turn + 1,
    // 階はまるごと作り直す（前の階の探索済みも持ち越さない）
    floor: { ...built, boss: lair ? freshBoss() : undefined },
    hero: { ...state.hero, player: placed },
    nextId,
    log: lair
      ? withLog(state.log, line, lairLine(state.dungeon))
      : withLog(state.log, line),
  });
};

/** 階段の上なら次の階へ。体力を最大の 4 分の 1 回復する（最下階には階段がない） */
export const descend = (state: GameState, rng: Rng): GameState | undefined => {
  const { player } = state.hero;
  if (tileAt(state.floor.map, player.pos) !== "stairs") return undefined;
  return goDown(state, rng, {
    hpChange: Math.floor(player.maxHp / 4),
    line: "地下 {depth} 階に降りた。",
  });
};
