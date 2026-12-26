import { defineSpec } from "spec-contract";

export const spec = defineSpec("terrain", {
  "tiles.visible": {
    given: "画面より広い面",
    when: "画面に入るタイルを並べる",
    yields: ["画面の外の列は並べない", "飾りを先に、地形を後に並べる"],
  },
  parallax: {
    given: "カメラが背景 1 枚より右にある",
    when: "背景を流す",
    yields: "画面の左端から右端まで、すき間なく背景が並ぶ",
  },
});
