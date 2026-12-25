import { defineSpec } from "spec-contract";

export const spec = defineSpec("dungeon", {
  "hud.level": {
    given: "レベルが上がって経験値がたまっている",
    when: "HUD に出す数値を取り出す",
    yields: [
      "レベルと、今の経験値・次のレベルに要る経験値が並ぶ",
      "攻撃力と防御力が並ぶ",
    ],
  },
  "swipe.direction": {
    when: "縦か横にスワイプする",
    yields: "移動量の大きい向きに 1 マス進む操作になる",
  },
  "swipe.short": {
    when: "ごく短くスワイプする",
    yields: "移動の操作にならない",
  },
  "camera.center": {
    given: "プレイヤーがマップの中ほどにいる",
    when: "表示範囲を決める",
    yields: "プレイヤーが表示範囲の中央に来る",
  },
  "camera.edge": {
    given: "プレイヤーがマップの端にいる",
    when: "表示範囲を決める",
    yields: "表示範囲がマップの外にはみ出さない",
  },
  "view.cells": {
    given: "マップの一部だけを探索済み",
    when: "描くマスを並べる",
    yields: ["表示範囲の中のマスだけが並ぶ", "未探索のマスは並ばない"],
  },
  "view.fit": {
    given: "盤面に使える領域が、表示範囲の比率より横長",
    when: "描くマスを並べる",
    yields: "盤面が領域の高さに収まる",
  },
  "sprite.clip": {
    when: "キャラクターの絵を盤面のマスに置く",
    yields: [
      "見える範囲がちょうどそのマスになる",
      "画像の中のその絵が、マスにぴったり重なる",
    ],
  },
  "tile.memory": {
    when: "マスの色を決める",
    yields: [
      "見えているマスは明るい色になる",
      "探索済みのマスは暗い色になる",
      "未探索のマスは描かない",
    ],
  },
});
