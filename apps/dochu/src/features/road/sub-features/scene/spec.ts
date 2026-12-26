import { defineSpec } from "spec-contract";

export const spec = defineSpec("scene", {
  "hero.frame": {
    given: "主人公がいろいろな動きをしている",
    when: "絵を選ぶ",
    yields: "のけぞり・斬る・投げる・空中・走る・待機の順に優先して選ぶ",
  },
  "sprite.anchor": {
    given: "足元に合わせる物と、中心に合わせる物がある",
    when: "32px のコマを置く",
    yields: [
      "足元に合わせる物は絵の下辺が箱の下辺にそろう",
      "中心に合わせる物は中心どうしがそろう",
    ],
  },
  camera: {
    given: "主人公が面の左端・中ほど・右端にいる",
    when: "カメラの位置を決める",
    yields: ["面の端は越えない", "中ほどでは主人公を画面の左から 4 割に置く"],
  },
  slash: {
    given: "右を向いて刀を振っている",
    when: "刀の軌跡を作る",
    yields: [
      "当たりのある間だけ主人公の前に弧を描く",
      "振り始めと振り終わりは描かない",
    ],
  },
  blink: {
    given: "被弾して無敵になっている",
    when: "描く物を作る",
    yields: "4 フレームごとに主人公を消して点滅させる",
  },
});
