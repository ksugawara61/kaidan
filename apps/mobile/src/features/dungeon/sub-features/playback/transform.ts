import type { Action, GameEvent, GameState, LastStep } from "@kaidan/core";

/**
 * 1 手を区切りごとに分けて見せる 1 コマ。game はそのコマの盤面（HUD・ログもこれで出す）、
 * last はそのコマで見せる起きたこと（1 つ前のコマの盤面からの差）。hold は次のコマへ進むまで見せておく長さ（ミリ秒、最後のコマは 0）
 */
export type BeatView = { game: GameState; last: LastStep; hold: number };
export type BeatsView = BeatView[];

/**
 * コマを見せておく長さ（ミリ秒）。プレイヤーの行動（first）は踏み込み・数字・倒れるのを見せ終えるまで、
 * 敵の攻撃（enemy）は 1 体ずつ少しずらす長さ、研いでいる 1 手（sharpen）は敵が近づくのが分かる長さ。
 * 1 手の合計は total を超えないよう縮める
 */
const HOLD = { first: 340, enemy: 260, sharpen: 420, total: 2600 } as const;

/** 2 コマ目からは、その手の行動（矢・杖が飛ぶ）をもう見せ終えているので、待ったとして渡す */
const SHOWN: Action = { type: "wait" };

/**
 * 最後の 1 手を、core が置いた区切り（pause）ごとのコマに分ける。プレイヤーの行動を見せてから、
 * 攻撃した敵を 1 体ずつ見せる（研ぐ手は 1 手ずつ）。最後の区切りのあとに何も起きていなければ、
 * 最後のコマを今の状態にする（敵が歩くだけの手は待たせない）。区切りがなければ今と同じ 1 コマ
 */
export const transformBeats = (game: GameState, last: LastStep): BeatsView => {
  const cuts: { state: GameState; events: GameEvent[] }[] = [];
  let events: GameEvent[] = [];
  for (const e of last.events) {
    if (e.type !== "pause") events.push(e);
    else {
      cuts.push({ state: e.state, events });
      events = [];
    }
  }
  const tail = cuts.at(-1);
  if (tail && !events.length) tail.state = game;
  else cuts.push({ state: game, events });
  const holds = cuts.map((c, i): number => {
    if (i === cuts.length - 1) return 0;
    if (c.events.some((e) => e.type === "sharpen")) return HOLD.sharpen;
    return i === 0 ? HOLD.first : HOLD.enemy;
  });
  const sum = holds.reduce((a, b) => a + b, 0);
  const scale = Math.min(1, HOLD.total / Math.max(1, sum));
  return cuts.map((c, i) => ({
    game: c.state,
    last: {
      action: i === 0 ? last.action : SHOWN,
      previous: cuts[i - 1]?.state ?? last.previous,
      events: c.events,
    },
    hold: Math.round((holds[i] ?? 0) * scale),
  }));
};
