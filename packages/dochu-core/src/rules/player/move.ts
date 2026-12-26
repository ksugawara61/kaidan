import { horizontal, pressed } from "../../domain/input/input.ts";
import type { Input, Player, TileMap } from "../../domain/state/types.ts";
import { TUNING } from "../../domain/tuning/tuning.ts";
import { moveBody } from "../../systems/collide/collide.ts";

const approach = (value: number, target: number, amount: number): number =>
  value < target
    ? Math.min(value + amount, target)
    : Math.max(value - amount, target);

/** 左右の入力で速さを変える。離すと地面では止まり、空中では少しずつ緩む */
const run = (player: Player, input: Input): Player => {
  const dir = horizontal(input);
  const accel = player.onGround ? TUNING.runAccel : TUNING.airAccel;
  const vx =
    dir === 0
      ? approach(player.vx, 0, player.onGround ? TUNING.friction : 0.05)
      : approach(player.vx, dir * TUNING.maxRun, accel);
  // 刀を振っている間は向きを変えない
  const facing = dir === 0 || player.slash > 0 ? player.facing : dir;
  return { ...player, vx, facing };
};

/**
 * 跳ぶ。地面を離れて少しの間（coyote）と、着地の少し前の押し（jumpBuffer）も跳べる。
 * 跳ぶを離すと上向きの速さを抑えて、短く跳ぶ
 */
const jump = (player: Player, input: Input, previous: Input): Player => {
  const jumpBuffer = pressed(input, previous, "jump")
    ? TUNING.jumpBuffer
    : Math.max(0, player.jumpBuffer - 1);
  const coyote = player.onGround
    ? TUNING.coyote
    : Math.max(0, player.coyote - 1);
  if (jumpBuffer > 0 && coyote > 0) {
    return {
      ...player,
      vy: -TUNING.jumpSpeed,
      jumpBuffer: 0,
      coyote: 0,
      onGround: false,
    };
  }
  const cut = !input.jump && player.vy < -TUNING.jumpCut;
  return {
    ...player,
    vy: cut ? -TUNING.jumpCut : player.vy,
    jumpBuffer,
    coyote,
  };
};

const fall = (player: Player): Player => ({
  ...player,
  vy: Math.min(player.vy + TUNING.gravity, TUNING.maxFall),
});

/** 1 フレーム分、走る・跳ぶ・落ちるを進めて地形にぶつける */
export const movePlayer = (
  map: TileMap,
  player: Player,
  input: Input,
  previous: Input,
): Player => {
  const next = fall(jump(run(player, input), input, previous));
  const { hitWall: _, ...moved } = moveBody(map, next);
  return moved;
};
