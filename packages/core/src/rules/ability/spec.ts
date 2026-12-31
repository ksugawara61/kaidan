import { defineSpec } from "spec-contract";

export const spec = defineSpec("ability", {
  split: {
    given: "隣にゼリーと、封印されたゼリーがいる",
    when: "それぞれを倒しきれない強さで殴る",
    yields: ["ゼリーは分裂する", "封印されたゼリーは分裂しない"],
  },
  steal: {
    given: "パンを持ち、隣にこそ泥がいる",
    when: "待ってから、逃げたこそ泥を倒す",
    yields: ["パンを盗まれ、こそ泥は離れた所へ逃げる", "倒すとパンを落とす"],
  },
  rust: {
    given: "傷んでいない岩角の剣（強さ 4）を装備し、隣にサビムシがいる",
    when: "何度も待つ",
    yields: "岩角の剣が錆びて、一気に元の半分（-2）まで下がる",
  },
  magic: {
    given: "離れた一直線上に影の術師がいる",
    when: "何度か待つ",
    yields: "離れた所から魔法を撃たれる",
  },
  dormant: {
    given: "眠っている眠り蜘蛛から 2 マス離れている",
    when: "待ってから、隣へ歩く",
    yields: ["待つ間は眠ったまま動かない", "隣に来ると目を覚ます"],
  },
  drain: {
    given: "レベル 3 で、隣に吸い取り霊がいる",
    when: "何度も待つ",
    yields: "レベルが下がる",
  },
});
