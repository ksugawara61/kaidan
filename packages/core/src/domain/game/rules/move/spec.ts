import { defineSpec } from "spec-contract";

export const spec = defineSpec("move", {
  "diagonal.floor": {
    given: "斜めの先が床で、縦と横の隣も床",
    when: "斜めに移動する",
    yields: ["斜めに 1 マス進む", "その方向を向く"],
  },
  "diagonal.corner": {
    given: "斜めの先は床だが、縦か横の隣が壁",
    when: "斜めに移動する",
    yields: ["角をまたげず進まない", "向きだけ変わり、ターンが進まない"],
  },
  "diagonal.attack": {
    given: "斜め隣に体力の少ない敵がいる",
    when: "敵の方向を攻撃する",
    yields: "敵を倒す",
  },
  "diagonal.attack-corner": {
    given: "斜め隣に敵がいるが、間の角が壁",
    when: "敵の方向を攻撃する",
    yields: ["攻撃は届かず、敵は倒れない", "空振りでもターンは進む"],
  },
  "move.enemy": {
    given: "隣に体力の少ない敵がいる",
    when: "敵の方向へ移動する",
    yields: ["殴らずに向きだけ変わる", "ターンが進まず、敵も動かない"],
  },
  face: {
    given: "見えている敵が離れた所にいる",
    when: "向きだけ変える",
    yields: ["その方向を向く", "ターンが進まず、敵も動かない"],
  },
  "attack.facing": {
    given: "向いている方向の斜め隣に体力の少ない敵がいる",
    when: "その場で攻撃する",
    yields: ["敵を倒す", "その場から動かない"],
  },
  "attack.air": {
    given: "向いている方向の隣が空の床",
    when: "その場で攻撃する",
    yields: ["空を切り、その場から動かない", "ターンが進む"],
  },
  "attack.dir": {
    given: "下を向いていて、右隣に体力の少ない敵がいる",
    when: "右を指定して攻撃する",
    yields: ["右を向く", "敵を倒す"],
  },
  "enemy.diagonal-attack": {
    given: "斜め隣に敵がいる",
    when: "その場で待つ",
    yields: "敵が斜めから攻撃してくる",
  },
  "enemy.corner": {
    given: "斜め隣に敵がいるが、間の角が壁",
    when: "その場で待つ",
    yields: ["敵は攻撃してこない", "敵は角を回り込んで縦か横の隣に来る"],
  },
  "enemy.diagonal-chase": {
    given: "見えている敵が斜めに離れた所にいる",
    when: "その場で待つ",
    yields: "敵が斜めに 1 歩近づく",
  },
  "enemy.fast": {
    given: "速い敵が 3 マス先にいる",
    when: "その場で待つ",
    yields: ["敵が 1 ターンで 2 歩近づく", "力は持ち越さない"],
  },
});
