import { defineSpec } from "spec-contract";

export const spec = defineSpec("combat", {
  "events.attack": {
    given: "隣に体力の多い敵がいる",
    when: "敵の方向を攻撃する",
    yields: [
      "プレイヤーが敵を攻撃したことが、起きたことに並ぶ",
      "敵の体力が減った分が、起きたことに並ぶ",
      "次の状態には起きたことを持ち越さない",
    ],
  },
  "events.defeat": {
    given: "隣に体力の少ない敵がいる",
    when: "敵を倒す",
    yields: "敵が倒れたことが、その敵の種類と位置つきで並ぶ",
  },
  "events.swing": {
    given: "向いている方向に敵がいない",
    when: "攻撃する",
    yields: "相手のいない攻撃（空を切った）が並ぶ",
  },
  "events.greet": {
    given: "隣に怒っていない店主がいる",
    when: "店主の方向を攻撃する",
    yields: "攻撃は並ばない（話しかけただけで、空を切ってもいない）",
  },
  "events.enemy": {
    given: "隣に起きている敵がいる",
    when: "その場で待つ",
    yields: [
      "敵がプレイヤーを攻撃したことが並ぶ",
      "プレイヤーの体力が減った分が並ぶ",
    ],
  },
  "events.asleep": {
    given: "隣の敵が眠っていて、この手で体力が自然に回復する",
    when: "その場で待つ",
    yields:
      "起きたことは何もない（眠っている敵は殴らず、回復は被弾に数えない）",
  },
  "materials.gather": {
    given: "隣に体力の少ないネズミがいて、そのネズミが素材を落とすシード",
    when: "ネズミを倒す",
    yields: [
      "獣の骨を 1 つ集め、持ち物は増えない",
      "手に入れたことをログに出す",
    ],
  },
  "materials.boss": {
    given: "隣に体力の少ない岩角の獣がいる最下階",
    when: "岩角の獣を倒す",
    yields: "岩角 2 つと獣の毛皮 2 つを必ず集める",
  },
});
