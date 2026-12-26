import type { Input } from "../state/types.ts";

/** 何も押していない入力 */
export const NO_INPUT: Input = {
  left: false,
  right: false,
  jump: false,
  attack: false,
  throw: false,
};

/** このフレームで押し始めたか */
export const pressed = (
  now: Input,
  previous: Input,
  key: keyof Input,
): boolean => now[key] && !previous[key];

/** 左右の入力を -1・0・1 にする（両方なら 0） */
export const horizontal = (input: Input): -1 | 0 | 1 => {
  if (input.left === input.right) return 0;
  return input.right ? 1 : -1;
};
