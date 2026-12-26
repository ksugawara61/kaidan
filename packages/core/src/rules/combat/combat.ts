import { removeCondition } from "../../domain/condition/conditions.ts";
import { ENEMY_STATS, enemyStatsAt } from "../../domain/enemy/enemies.ts";
import { equipmentBonus } from "../../domain/item/items.ts";
import { gainXp } from "../../domain/level/level.ts";
import type { Rng } from "../../domain/rng/rng.ts";
import type { Actor, Enemy, GameState } from "../../domain/state/types.ts";

export const LOG_LIMIT = 5;

/** 攻撃力 − 防御力 ± 1。最低でも 1 は通る */
export const damage = (rng: Rng, attacker: Actor, defender: Actor): number =>
  Math.max(1, attacker.atk - defender.def + rng.int(-1, 1));

export const withLog = (log: readonly string[], ...lines: string[]): string[] =>
  [...log, ...lines].slice(-LOG_LIMIT);

/** 装備の上乗せを足したプレイヤーの攻撃力・防御力 */
export const armed = (
  state: Pick<GameState, "player" | "inventory" | "equipment">,
): Actor => {
  const bonus = equipmentBonus(state.inventory, state.equipment);
  return {
    ...state.player,
    atk: state.player.atk + bonus.atk,
    def: state.player.def + bonus.def,
  };
};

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

/** 敵に dmg のダメージを与える。体力が尽きれば倒す */
export const hurtEnemy = (
  state: GameState,
  enemy: Enemy,
  dmg: number,
): GameState => {
  const hp = enemy.hp - dmg;
  if (hp <= 0) return defeat(state, enemy);
  return {
    ...state,
    // 殴られると目を覚ます
    enemies: state.enemies.map((e) =>
      e.id === enemy.id ? removeCondition({ ...e, hp }, "sleep") : e,
    ),
    log: withLog(
      state.log,
      `${ENEMY_STATS[enemy.kind].name}に ${dmg} のダメージ。`,
    ),
  };
};
