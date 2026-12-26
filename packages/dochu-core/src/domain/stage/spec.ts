import { defineSpec } from "spec-contract";

export const spec = defineSpec("stage", {
  "tiled.tiles": {
    given: "Tiled で作った面の JSON がある",
    when: "面として読む",
    yields: "最初のタイル層の番号を、反転の印を外して地形にする",
  },
  "tiled.spawns": {
    given: "オブジェクト層に主人公・敵・知らない種類の物が置いてある",
    when: "面として読む",
    yields: [
      "知っている種類だけを足元の位置で置き物にする",
      "知らない種類は無視する",
    ],
  },
  "tiles.outside": {
    when: "面の外のタイルを調べる",
    yields: ["左右と上は足場として扱う", "下は穴として扱う"],
  },
});
