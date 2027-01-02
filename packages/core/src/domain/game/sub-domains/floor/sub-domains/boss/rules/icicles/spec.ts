import { defineSpec } from "spec-contract";

export const spec = defineSpec("icicles", {
  "icicles.cells": {
    given: "霜の大狼から 6 マス以内にプレイヤーがいる",
    when: "氷柱が落ちるマスを見る",
    yields: [
      "プレイヤーのマスと斜めの隣は落ち、縦横の隣は落ちない（2 マス以内の市松模様）",
      "7 マス以上離れると届かない",
    ],
  },
  "icicles.dodge": {
    given: "霜の大狼が氷柱落としを予告した",
    when: "縦に 1 歩、斜めに 1 歩それぞれ動いてから、ボスの手番",
    yields: [
      "縦に動くと当たらない",
      "斜めに動くと当たって痛手を受ける",
      "外しても隙はできない",
    ],
  },
});
