import { defineSpec } from "spec-contract";

export const spec = defineSpec("condition-rules", {
  "player.sleep": {
    given: "プレイヤーが眠っていて、隣に敵がいる",
    when: "敵のほうへ歩こうとする",
    yields: ["何もせずにターンが進み、敵は無傷", "眠りが 1 減る"],
  },
  "player.confused": {
    given: "混乱したプレイヤーが四方を壁に囲まれている",
    when: "歩こうとする",
    yields: "壁によろけても手番を使う",
  },
  "player.confused-attack": {
    given: "混乱したプレイヤーが広い部屋にいる",
    when: "上を指定して何度も攻撃する",
    yields: "攻撃する向きがでたらめになる",
  },
  "player.fast": {
    given: "プレイヤーが倍速で、離れた所に敵がいる",
    when: "2 ターン待つ",
    yields: "敵は 1 回しか近づかない",
  },
  "enemy.sleep": {
    given: "眠り薬を持ち、向いている方向の離れた所に敵がいる",
    when: "眠り薬を投げてから、もう 1 ターン待ち、矢を撃つ",
    yields: ["敵は眠って動かない", "矢で傷つくと目を覚ます"],
  },
  "enemy.tablet": {
    given: "眠りの石板を持ち、見える所に敵が 2 体いる",
    when: "石板を読む",
    yields: "見えている敵がすべて眠る",
  },
  "drink.haste": {
    given: "速さの薬を持っている",
    when: "飲む",
    yields: "プレイヤーが倍速になる",
  },
});
