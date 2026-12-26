import { centerX } from "../../domain/box/box.ts";
import { pressed } from "../../domain/input/input.ts";
import type {
  Box,
  Input,
  Player,
  Projectile,
} from "../../domain/state/types.ts";
import { TUNING } from "../../domain/tuning/tuning.ts";

const tick = (n: number) => Math.max(0, n - 1);

/** 刀が当たる範囲。振っている途中の決まったフレームだけある */
export const slashBox = (player: Player): Box | undefined => {
  const elapsed = TUNING.slash - player.slash;
  const [from, to] = TUNING.slashActive;
  if (player.slash === 0 || elapsed < from || elapsed > to) return undefined;
  const w = TUNING.slashReach;
  return {
    x: player.facing > 0 ? player.x + player.w : player.x - w,
    y: player.y + 2,
    w,
    h: player.h - 4,
  };
};

/** 向いている方へ手裏剣を 1 枚出す */
const shuriken = (player: Player, id: number): Projectile => ({
  id,
  x: centerX(player) - 4 + player.facing * 6,
  y: player.y + 8,
  w: 8,
  h: 8,
  vx: player.facing * TUNING.projectileSpeed,
  life: TUNING.projectileLife,
});

/**
 * 攻撃のボタンで刀を振り、投げるのボタンで手裏剣を投げる。どちらも押した瞬間だけ反応し、
 * 刀を振っている間は次を振れない。手裏剣は画面に出ている数に上限がある
 */
export const act = (
  player: Player,
  input: Input,
  previous: Input,
  options: { flying: number; nextId: number },
): { player: Player; thrown?: Projectile } => {
  const timers = {
    ...player,
    slash: tick(player.slash),
    throwCooldown: tick(player.throwCooldown),
    throwPose: tick(player.throwPose),
    invincible: tick(player.invincible),
  };
  if (pressed(input, previous, "attack") && timers.slash === 0) {
    return { player: { ...timers, slash: TUNING.slash } };
  }
  const canThrow =
    timers.throwCooldown === 0 && options.flying < TUNING.maxProjectiles;
  if (pressed(input, previous, "throw") && canThrow) {
    return {
      player: {
        ...timers,
        throwCooldown: TUNING.throwCooldown,
        throwPose: TUNING.throwPose,
      },
      thrown: shuriken(timers, options.nextId),
    };
  }
  return { player: timers };
};
