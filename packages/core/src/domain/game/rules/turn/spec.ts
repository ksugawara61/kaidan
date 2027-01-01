import { defineSpec } from "spec-contract";

export const spec = defineSpec("turn", {
  "new-game.same-seed": {
    when: "同じシードでゲームを 2 回始める",
    yields: "同じダンジョンと同じ敵の配置になる",
  },
  "move.floor": {
    given: "隣が床",
    when: "床の方向へ移動する",
    yields: ["1 マス進む", "ターンが 1 進む"],
  },
  "move.wall": {
    given: "隣が壁",
    when: "壁の方向へ移動する",
    yields: ["向きだけ変わる", "ターンが進まない"],
  },
  "attack.kill": {
    given: "隣に体力の少ない敵がいる",
    when: "敵の方向を攻撃する",
    yields: ["敵を倒す", "倒したことがログに出る"],
  },
  "attack.xp": {
    given: "深い階で、隣に体力の少ない敵がいる",
    when: "敵を倒す",
    yields: ["その階に応じた経験値が入る", "得た経験値がログに出る"],
  },
  "attack.level-up": {
    given: "次のレベルまであと少しで、隣に体力の少ない敵がいる",
    when: "敵を倒す",
    yields: ["レベルが上がって強くなる", "レベルが上がったことがログに出る"],
  },
  "enemy.chase": {
    given: "見えている敵が離れた所にいる",
    when: "その場で待つ",
    yields: "敵が 1 歩近づく",
  },
  "enemy.unseen": {
    given: "壁の向こうに敵がいる",
    when: "その場で待つ",
    yields: "敵は動かない",
  },
  "enemy.attack": {
    given: "隣に敵がいる",
    when: "その場で待つ",
    yields: "プレイヤーの体力が減る",
  },
  "descend.stairs": {
    given: "階段の上にいる",
    when: "階段を降りる",
    yields: [
      "地下の深さが 1 増える",
      "新しいマップの開始地点に立つ",
      "レベルと経験値はそのまま",
    ],
  },
  "descend.goal": {
    given: "岩角の洞の地下 4 階で階段の上にいる",
    when: "階段を降りる",
    yields: [
      "地下 5 階の大部屋に着き、階段はない",
      "岩角の獣が 1 体だけいて眠っている",
      "奥でボスが眠っていることがログに出る",
    ],
  },
  "descend.not-on-stairs": {
    given: "階段の上にいない",
    when: "階段を降りる",
    yields: "状態が変わらない",
  },
  death: {
    given: "体力が 1 で隣に敵がいる",
    when: "その場で待つ",
    yields: ["力尽きる", "それ以降の行動を受け付けない"],
  },
  replay: {
    given: "あるシードで遊んだ行動の列がある",
    when: "同じシードと行動の列で再生する",
    yields: "同じ状態になる",
  },
});
