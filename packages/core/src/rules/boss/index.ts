import {
  hasCondition,
  removeCondition,
} from "../../domain/game/shared/condition/index.ts";
import {
  atLair,
  DUNGEON_DEFS,
} from "../../domain/game/shared/dungeon/index.ts";
import {
  ALL_DIRS,
  add,
  DIRS,
  isWalkable,
  samePos,
} from "../../domain/game/shared/grid/index.ts";
import { brokenLabel } from "../../domain/game/sub-domains/floor/sub-domains/boss/parts.ts";
import {
  cellsAt,
  distanceTo,
  enemyCells,
  isBig,
} from "../../domain/game/sub-domains/floor/sub-domains/enemy/footprint.ts";
import { ENEMY_STATS } from "../../domain/game/sub-domains/floor/sub-domains/enemy/stats.ts";
import type { Enemy } from "../../domain/game/sub-domains/floor/sub-domains/enemy/types.ts";
import type {
  Actor,
  Dungeon,
  FloorMap,
  GameState,
  Pos,
  RoomRect,
} from "../../domain/game/types.ts";
import { generateArena } from "../../systems/map/arena.ts";
import { withLog } from "../shared/index.ts";

/** プレイヤーがボスからこのマス数まで近づくと、ボスが目を覚ます（殴っても起きる） */
export const BOSS_WAKE_DISTANCE = 3;
/** 眠った状態で待つボスの眠りの長さ（実質、起こされるまで） */
const DORMANT_TURNS = 9999;

/** 最下階の中身。ふつうの階（rules/turn/floor の BuiltFloor）と同じ形で、道具・罠・お金・店はない */
export type Lair = {
  readonly map: FloorMap;
  readonly player: Actor;
  readonly enemies: Enemy[];
  readonly items: [];
  readonly traps: [];
  readonly rooms: readonly RoomRect[];
  readonly goldPiles: [];
  readonly materialPiles: [];
  readonly monsterHouse?: undefined;
  readonly shop?: undefined;
  readonly nextId: number;
};

/** 最下階を作る。大部屋の右の奥でボスが眠っていて、ほかの敵・道具・罠・階段はない */
export const buildLair = (
  dungeon: Dungeon,
  player: Omit<Actor, "pos">,
  firstId: number,
): Lair => {
  const arena = generateArena();
  const kind = DUNGEON_DEFS[dungeon].boss;
  const { hp, atk, def } = ENEMY_STATS[kind];
  const boss: Enemy = {
    id: firstId,
    kind,
    pos: arena.lair,
    hp,
    maxHp: hp,
    atk,
    def,
    energy: 0,
    conditions: { sleep: DORMANT_TURNS },
  };
  return {
    map: arena.map,
    player: { ...player, pos: arena.start },
    enemies: [boss],
    items: [],
    traps: [],
    rooms: [arena.room],
    goldPiles: [],
    materialPiles: [],
    nextId: firstId + 1,
  };
};

/** 最下階に降りたときの記録の 1 行 */
export const lairLine = (dungeon: Dungeon): string =>
  `奥で${ENEMY_STATS[DUNGEON_DEFS[dungeon].boss].name}が眠っている……`;

/** 眠っているボスは、プレイヤーが近づくと目を覚ます。ボスでなければそのまま */
export const wakeBoss = (state: GameState, enemy: Enemy): GameState => {
  const near = distanceTo(enemy, state.hero.player.pos) <= BOSS_WAKE_DISTANCE;
  const woke = near && hasCondition(enemy, "sleep");
  const next = woke ? removeCondition(enemy, "sleep") : enemy;
  return {
    ...state,
    floor: {
      ...state.floor,
      enemies: state.floor.enemies.map((e) => (e.id === enemy.id ? next : e)),
    },
    ...(woke
      ? {
          log: withLog(
            state.log,
            `${ENEMY_STATS[enemy.kind].name}が目を覚ました！`,
          ),
        }
      : {}),
  };
};

/** ボスが pos へ動けるか。占めるマスがどれも床で、プレイヤーとほかの敵に重ならない */
const fits = (state: GameState, boss: Enemy, pos: Pos): boolean => {
  const others = state.floor.enemies
    .filter((e) => e.id !== boss.id)
    .flatMap(enemyCells);
  return cellsAt(boss, pos).every(
    (c) =>
      isWalkable(state.floor.map, c) &&
      !samePos(c, state.hero.player.pos) &&
      !others.some((o) => samePos(o, c)),
  );
};

/**
 * 大きな敵（2 × 2）がプレイヤーへ 1 歩近づいた先の左上。8 方向のうち、占めるマスがすべて空いていて
 * いちばん近づける向きを選ぶ。近づけなければ undefined
 */
export const bigStepToward = (
  state: GameState,
  boss: Enemy,
): Pos | undefined => {
  const here = distanceTo(boss, state.hero.player.pos);
  let best: { pos: Pos; dist: number } | undefined;
  for (const dir of ALL_DIRS) {
    const pos = add(boss.pos, DIRS[dir]);
    if (!fits(state, boss, pos)) continue;
    const dist = distanceTo({ kind: boss.kind, pos }, state.hero.player.pos);
    if (dist < (best?.dist ?? here)) best = { pos, dist };
  }
  return best?.pos;
};

/** 最下階でボスを倒したら冒険をやり遂げる。それ以外はそのまま */
export const settleLair = (state: GameState): GameState => {
  if (state.status !== "playing" || !atLair(state)) return state;
  if (state.floor.enemies.some(isBig)) return state;
  const { name } = ENEMY_STATS[DUNGEON_DEFS[state.dungeon].boss];
  return {
    ...state,
    status: "cleared",
    log: withLog(state.log, `${name}を討ち取った！`),
  };
};

/**
 * HUD に出すボスの名前と体力。awake は目を覚ましている、enraged は怒っている、stunned は隙がある、
 * broken は壊した部位の印（「角折れ」。壊していなければ空文字）
 */
export type BossSummary = {
  readonly name: string;
  readonly hp: number;
  readonly maxHp: number;
  readonly awake: boolean;
  readonly enraged: boolean;
  readonly stunned: boolean;
  readonly broken: string;
};

/** 最下階のボス。最下階でないか、倒したあとなら undefined */
export const summarizeBoss = (state: GameState): BossSummary | undefined => {
  const boss = atLair(state) ? state.floor.enemies.find(isBig) : undefined;
  if (!boss) return undefined;
  return {
    name: ENEMY_STATS[boss.kind].name,
    hp: boss.hp,
    maxHp: boss.maxHp,
    awake: !hasCondition(boss, "sleep"),
    enraged: state.floor.boss?.enraged ?? false,
    stunned: (state.floor.boss?.stunned ?? 0) > 0,
    broken: brokenLabel(state.floor.boss, boss.kind),
  };
};
