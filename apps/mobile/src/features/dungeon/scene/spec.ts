import { defineSpec } from "spec-contract";

export const spec = defineSpec("dungeon-scene", {
  "scene.tiles": {
    given: "マップの一部だけを探索済みで、その一部が見えている",
    when: "3D に並べるマスを決める",
    yields: ["探索済みのマスだけが並ぶ", "今見えているマスだけが明るい"],
  },
  "scene.actors": {
    given: "見えている敵と見えていない敵がいる",
    when: "3D に並べるキャラクターを決める",
    yields: "見えている敵とプレイヤーだけが並ぶ",
  },
  "scene.items": {
    given:
      "探索済みのマスと、まだ見ていないマスに道具が落ちていて、見つかった罠と見つかっていない罠がある",
    when: "3D に並べる道具を決める",
    yields: [
      "探索済みのマスの道具と、見つかった罠だけが並ぶ",
      "薬は冒険ごとの見た目の絵で描く",
    ],
  },
  "effects.attack": {
    given: "プレイヤーが隣の敵を殴って体力を減らした",
    when: "前後の状態の差から演出を組み立てる",
    yields: [
      "プレイヤーが敵のほうへ踏み込む",
      "敵の上に減った体力の数字が出る",
      "画面は揺れない",
    ],
  },
  "effects.defeat": {
    given: "プレイヤーが敵を倒した",
    when: "前後の状態の差から演出を組み立てる",
    yields: "倒れて消える敵の絵が出る",
  },
  "effects.counter": {
    given: "隣で動かなかった敵にプレイヤーが殴られた",
    when: "前後の状態の差から演出を組み立てる",
    yields: [
      "その敵がプレイヤーのほうへ踏み込む",
      "プレイヤーの上に数字が出て、画面が揺れる",
    ],
  },
  "effects.floor": {
    given: "階段を降りて階が変わった",
    when: "前後の状態の差から演出を組み立てる",
    yields: "演出を何も出さない",
  },
  "digits.split": {
    when: "2 桁のダメージを数字の絵にする",
    yields: "1 桁ずつ、中央ぞろえで並ぶ",
  },
});
