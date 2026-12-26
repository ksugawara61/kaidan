import { defineSpec } from "spec-contract";

export const spec = defineSpec("game", {
  start: {
    given: "主人公・化け狸・小判・ゴールを置いた面",
    when: "始める",
    yields: ["置いた所に足元を合わせて並ぶ", "体力は最大で、点は 0"],
  },
  clear: {
    given: "ゴールの手前に立っている",
    when: "右へ走り続ける",
    yields: ["途中の小判を拾って点が入る", "ゴールに触れると面クリアになる"],
  },
  "defeat.score": {
    given: "化け狸が目の前にいる",
    when: "刀を振る",
    yields: "2 回当てると倒れて点が入り、しばらくして消える",
  },
  "lost.pit": {
    given: "穴の手前に立っている",
    when: "右へ走り続ける",
    yields: "穴の底より下に落ちると負けになる",
  },
  "lost.hp": {
    given: "体力 1 で化け狸が近づいてくる",
    when: "何もしないで待つ",
    yields: ["触れられると負けになる", "負けたあとは状態が動かない"],
  },
});
