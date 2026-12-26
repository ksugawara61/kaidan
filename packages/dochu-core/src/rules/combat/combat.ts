import { centerX, overlaps } from "../../domain/box/box.ts";
import type {
  Box,
  Enemy,
  Player,
  Projectile,
} from "../../domain/state/types.ts";
import { TUNING } from "../../domain/tuning/tuning.ts";

const alive = (enemy: Enemy) => enemy.hp > 0;

/** 1 発当てる。のけぞっている間は当たらない（刀の 1 振りで何度も減らさない） */
const damage = (enemy: Enemy, from: Box): Enemy => {
  const hp = enemy.hp - 1;
  const away = centerX(enemy) >= centerX(from) ? 1 : -1;
  return {
    ...enemy,
    hp,
    hurt: TUNING.enemyHurt,
    vx: away * 1.5,
    vy: -2,
    defeated: hp > 0 ? 0 : TUNING.enemyDefeated,
  };
};

const hittable = (enemy: Enemy) => alive(enemy) && enemy.hurt === 0;

/**
 * 刀と手裏剣を敵に当てる。手裏剣は当たると消える。倒した数を返す（点に使う）
 */
export const strike = (
  enemies: readonly Enemy[],
  weapons: { slash: Box | undefined; projectiles: readonly Projectile[] },
): { enemies: Enemy[]; projectiles: Projectile[]; defeated: number } => {
  const spent = new Set<number>();
  const next = enemies.map((enemy) => {
    if (!hittable(enemy)) return enemy;
    if (weapons.slash && overlaps(weapons.slash, enemy)) {
      return damage(enemy, weapons.slash);
    }
    const shot = weapons.projectiles.find(
      (p) => !spent.has(p.id) && overlaps(p, enemy),
    );
    if (!shot) return enemy;
    spent.add(shot.id);
    return damage(enemy, shot);
  });
  const defeated = next.filter(
    (e, i) => !alive(e) && enemies[i] !== undefined && alive(enemies[i]),
  ).length;
  return {
    enemies: next,
    projectiles: weapons.projectiles.filter((p) => !spent.has(p.id)),
    defeated,
  };
};

/** 敵に触れたら 1 減らし、敵と反対へはじき、しばらく無敵にする */
export const touch = (player: Player, enemies: readonly Enemy[]): Player => {
  if (player.invincible > 0) return player;
  const enemy = enemies.find((e) => alive(e) && overlaps(player, e));
  if (!enemy) return player;
  const away = centerX(player) >= centerX(enemy) ? 1 : -1;
  return {
    ...player,
    hp: player.hp - 1,
    invincible: TUNING.invincible,
    vx: away * TUNING.knockback.vx,
    vy: -TUNING.knockback.vy,
    onGround: false,
    slash: 0,
  };
};
