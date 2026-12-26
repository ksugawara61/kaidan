import { ENEMY_STATS, enemyStatsAt } from "../../domain/enemy/enemies.ts";
import {
  add,
  canStep,
  DIRS,
  reaches,
  samePos,
} from "../../domain/grid/grid.ts";
import { gainXp } from "../../domain/level/level.ts";
import type { Rng } from "../../domain/rng/rng.ts";
import type { Dir, Enemy, GameState } from "../../domain/state/types.ts";
import { damage, withLog } from "../turn/combat.ts";

/** 敵を倒して経験値を得る。深い階の敵ほど多くもらえ、たまればレベルが上がる */
const defeat = (state: GameState, enemy: Enemy): GameState => {
  const { name, xp } = enemyStatsAt(enemy.kind, state.depth);
  const gained = gainXp(state, xp);
  const levelLogs = gained.levelUps.map(
    (level) => `レベル ${level} に上がった！`,
  );
  return {
    ...state,
    player: gained.player,
    level: gained.level,
    xp: gained.xp,
    enemies: state.enemies.filter((e) => e.id !== enemy.id),
    log: withLog(state.log, `${name}を倒した。経験値 ${xp}。`, ...levelLogs),
  };
};

/** 敵を攻撃する。体力が尽きれば倒す */
const attack = (state: GameState, rng: Rng, enemy: Enemy): GameState => {
  const dmg = damage(rng, state.player, enemy);
  const hp = enemy.hp - dmg;
  if (hp <= 0) return defeat(state, enemy);
  return {
    ...state,
    enemies: state.enemies.map((e) => (e.id === enemy.id ? { ...e, hp } : e)),
    log: withLog(
      state.log,
      `${ENEMY_STATS[enemy.kind].name}に ${dmg} のダメージ。`,
    ),
  };
};

export type MoveResult =
  /** 手番を使った（移動か攻撃） */
  | { readonly acted: true; readonly state: GameState }
  /** 壁や角に阻まれた。向きだけ変わり、手番は使わない */
  | { readonly acted: false; readonly state: GameState };

/**
 * dir の方向へ動く。先に敵がいて角をまたがずに届けば攻撃、動ければ移動。
 * どちらでもなければ向きだけ変えて手番を使わない
 */
export const playerMove = (
  state: GameState,
  rng: Rng,
  dir: Dir,
): MoveResult => {
  const faced = { ...state, facing: dir };
  const from = state.player.pos;
  const delta = DIRS[dir];
  const target = add(from, delta);
  const enemy = state.enemies.find((e) => samePos(e.pos, target));
  if (enemy) {
    if (!reaches(state.map, from, target))
      return { acted: false, state: faced };
    return { acted: true, state: attack(faced, rng, enemy) };
  }
  if (!canStep(state.map, from, delta)) return { acted: false, state: faced };
  return {
    acted: true,
    state: { ...faced, player: { ...state.player, pos: target } },
  };
};
