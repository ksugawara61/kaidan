import { defineSpec } from "spec-contract";

export const spec = defineSpec("enemy", {
  "depth.first": {
    when: "地下 1 階の敵の能力を見る",
    yields: "元の能力と経験値のまま",
  },
  "depth.deeper": {
    when: "深い階の敵の能力を見る",
    yields: ["体力・攻撃力・防御力が伸びる", "倒したときの経験値も増える"],
  },
  "depth.kinds": {
    when: "浅い階・中くらいの階・深い階に出る敵の種類を見る",
    yields: [
      "弱い敵は浅い階にしか出ない",
      "強い敵は深い階にだけ出る",
      "店主とボスは自然には出ない",
    ],
  },
  "depth.count": {
    when: "階ごとの 1 部屋の敵の数の上限を見る",
    yields: ["2 階ごとに 1 体増える", "3 体で止まる"],
  },
  "speed.normal": {
    when: "ふつうの速さの敵が何ターンか過ごす",
    yields: "毎ターン 1 回動ける",
  },
  "speed.fast": {
    when: "速い敵が 1 ターン過ごす",
    yields: "2 回動ける",
  },
  "speed.slow": {
    when: "遅い敵が何ターンか過ごす",
    yields: "2 ターンに 1 回だけ動ける",
  },
  "footprint.boss": {
    given: "左上が (3, 4) のボス",
    when: "占めるマス・そのマスにいる敵・離れた所からの距離を見る",
    yields: [
      "(3, 4) から (4, 5) までの 2 × 2 マスを占める",
      "右下の (4, 5) を見ても、そのボスが見つかる",
      "右へ 2 マス離れた (6, 5) からは、いちばん近いマスまでの 2 マスと数える",
      "真ん中は (3.5, 4.5)",
    ],
  },
  "footprint.small": {
    given: "(3, 4) のネズミ",
    when: "占めるマスを見る",
    yields: "(3, 4) の 1 マスだけ",
  },
});
