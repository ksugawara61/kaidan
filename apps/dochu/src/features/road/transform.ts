import type { GameState, Input } from "@kaidan/dochu-core";

/** 手応えの強さ。被弾が強く、敵に当てたのが中くらい、小判が軽い */
export type FeelView = "heavy" | "medium" | "light" | undefined;

/** 操作のボタン（core の Input のキー） */
export type KeyView = keyof Input;

export type HudView = {
  hearts: boolean[];
  score: string;
  status: GameState["status"];
};

/** 体力（ハート）と点 */
export const transformHud = (
  state: GameState,
  options: { maxHp: number },
): HudView => ({
  hearts: Array.from({ length: options.maxHp }, (_, i) => i < state.player.hp),
  score: String(state.score).padStart(5, "0"),
  status: state.status,
});

/** 進める前と後の状態から、鳴らす手応えを決める */
export const transformFeel = (
  before: GameState,
  after: GameState,
): FeelView => {
  if (after.player.hp < before.player.hp) return "heavy";
  const hit = after.enemies.some(
    (e) => e.hurt > (before.enemies.find((b) => b.id === e.id)?.hurt ?? 0),
  );
  if (hit) return "medium";
  return after.score > before.score ? "light" : undefined;
};

/**
 * 押したキーを入力に反映する。key は画面のボタンの名前（left など）か、
 * web のキーボードのキー（矢印か A/D で左右、Z・スペース・上で跳ぶ、X で斬る、C で投げる）。
 * 使わないキーなら入力をそのまま返す
 */
const KEYS: Record<string, KeyView> = {
  left: "left",
  right: "right",
  jump: "jump",
  attack: "attack",
  throw: "throw",
  arrowleft: "left",
  arrowright: "right",
  arrowup: "jump",
  a: "left",
  d: "right",
  z: "jump",
  " ": "jump",
  x: "attack",
  c: "throw",
};

export const transformInput = (
  input: Input,
  options: { key: string; down: boolean },
): Input => {
  const key = KEYS[options.key.toLowerCase()];
  if (!key || input[key] === options.down) return input;
  return { ...input, [key]: options.down };
};
