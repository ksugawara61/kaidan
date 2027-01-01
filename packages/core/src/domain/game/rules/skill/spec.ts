import { defineSpec } from "spec-contract";

export const spec = defineSpec("skill", {
  "fireball.hit": {
    given: "Lv 1 の魔法使いで満腹度 50、向いている方向の離れた所に敵がいる",
    when: "火の玉を唱える",
    yields: ["敵に 8 のダメージ", "満腹度が 4 減り、手番を使う"],
  },
  "fireball.level": {
    given: "Lv 4 の魔法使いで、向いている方向に敵がいる",
    when: "火の玉を唱える",
    yields: "レベルが上がった分だけ強く、17 のダメージ",
  },
  "gust.knock": {
    given: "Lv 3 の魔法使いで、隣に敵がいて、その先 3 マスで壁",
    when: "吹き飛ばしを唱える",
    yields: "敵は壁の手前まで飛ばされてダメージを受ける",
  },
  "lull.sleep": {
    given: "Lv 5 の魔法使いで、向いている方向に敵がいる",
    when: "眠りを唱える",
    yields: "敵が眠る",
  },
  "thunder.all": {
    given: "Lv 8 の魔法使いで、見えている所に敵が 2 体いる",
    when: "雷を唱える",
    yields: "どちらの敵にも 32 のダメージ",
  },
  "pray.heal": {
    given: "体力 5 / 20 の僧侶で満腹度 50",
    when: "祈る",
    yields: ["体力が最大の 4 割（8）戻る", "満腹度が 10 減る"],
  },
  "refuse.hungry": {
    given: "満腹度 3 の魔法使い",
    when: "火の玉を唱えようとする",
    yields: ["唱えられない", "満腹度もターンも変わらない"],
  },
  "refuse.unlearned": {
    given: "Lv 1 の魔法使い",
    when: "Lv 8 で覚える雷を唱えようとする",
    yields: "まだ使えないと出て、手番を使わない",
  },
  "refuse.job": {
    given: "剣士",
    when: "火の玉を唱えようとする",
    yields: "使えず、手番を使わない",
  },
  "smash.hit": {
    given: "Lv 1 の戦士で、向いている隣に敵がいる",
    when: "渾身の一撃を使う",
    yields: "攻撃力の 2 倍の 8 のダメージ",
  },
  "sweep.all": {
    given: "体力 20 の Lv 4 の戦士で、右隣と左下に敵がいる",
    when: "なぎ払いを使う",
    yields: [
      "どちらの敵にも 4 のダメージ",
      "体力で払う（最大体力 20 の 15% で 3 減る）",
    ],
  },
  "roar.slow": {
    given: "Lv 7 の戦士で、見えている所に敵が 2 体いる",
    when: "雄叫びを使う",
    yields: "どちらの敵も鈍足になる",
  },
  "refuse.hp": {
    given: "体力 3 の戦士",
    when: "最大体力の 15%（3）を使う渾身の一撃を使おうとする",
    yields: "倒れてしまうので使えず、体力もターンも変わらない",
  },
});
