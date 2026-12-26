/**
 * 動きの数値。速さは 1 フレーム（1/60 秒）あたりの px、時間はフレーム数。
 * 1 マスは 16px。ジャンプの高さはおよそ JUMP_SPEED² / (2 × GRAVITY) ≒ 55px（3 マス半）
 */
export const TUNING = {
  gravity: 0.35,
  maxFall: 6,
  runAccel: 0.3,
  airAccel: 0.2,
  maxRun: 2.4,
  friction: 0.3,
  jumpSpeed: 6.2,
  /** 跳ぶを離したときの上向きの速さの上限（小さく跳ぶ） */
  jumpCut: 2,
  coyote: 6,
  jumpBuffer: 6,
  slash: 16,
  /** 刀が当たるのは振り始めてからこの範囲のフレーム */
  slashActive: [3, 10],
  slashReach: 20,
  throwCooldown: 20,
  throwPose: 10,
  maxProjectiles: 2,
  projectileSpeed: 4.5,
  projectileLife: 45,
  playerHp: 3,
  invincible: 90,
  knockback: { vx: 2, vy: 3.5 },
  enemySpeed: 0.5,
  enemyHp: 2,
  enemyHurt: 18,
  enemyDefeated: 30,
  kobanScore: 10,
  enemyScore: 100,
} as const;
