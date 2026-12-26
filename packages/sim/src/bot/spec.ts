import { defineSpec } from "spec-contract";

export const spec = defineSpec("bot", {
  attack: {
    given: "斜め隣に敵がいる",
    when: "ボットが手を選ぶ",
    yields: "敵の方向へ動いて殴る",
  },
  descend: {
    given: "階段の上にいる",
    when: "ボットが手を選ぶ",
    yields: "階段を降りる",
  },
  "to-stairs": {
    given: "壁の向こうに階段が見えている",
    when: "ボットが手を選ぶ",
    yields: "壁を回り込む最短経路の 1 歩目へ動く",
  },
  "item.heal": {
    given: "体力が減っていて、回復の薬を持っている",
    when: "ボットが手を選ぶ",
    yields: "回復の薬を飲む",
  },
  "item.gear": {
    given: "短剣を装備していて、剣も持っている",
    when: "ボットが手を選ぶ",
    yields: "強い剣に持ち替える",
  },
  "item.cursed": {
    given: "呪われた短剣を装備していて、剣も持っている",
    when: "お祓いの石板があるときとないときにボットが手を選ぶ",
    yields: ["石板があれば読む", "なければ持ち替えようとしない"],
  },
  "item.try": {
    given: "まだ分からない薬を持ち、敵が見えない階段の上にいる",
    when: "ボットが手を選ぶ",
    yields: "薬を試しに飲む",
  },
  "item.shoot": {
    given: "矢を持ち、離れた一直線上に敵がいる",
    when: "向きが違うときと合っているときにボットが手を選ぶ",
    yields: ["まず敵の方へ向き直る", "向いていれば矢を撃つ"],
  },
  "pick-up": {
    given: "まだ見ていない所があり、見えている床に道具が落ちている",
    when: "お腹に余裕があるときにボットが手を選ぶ",
    yields: "道具を拾いに行く",
  },
  explore: {
    given: "階段がまだ見えておらず、まだ見ていない所がある",
    when: "ボットが手を選ぶ",
    yields: "まだ見ていない所へ向かう",
  },
});
