import { defineSpec } from "spec-contract";

export const spec = defineSpec("road", {
  hud: {
    given: "体力 2 で 120 両持っている",
    when: "体力と点を表示する形にする",
    yields: ["3 つのうち 2 つが埋まったハートになる", "点は 5 桁にそろえる"],
  },
  "feel.hit": {
    given: "主人公が敵に触れて体力が減った",
    when: "手応えを決める",
    yields: "強い手応えになる",
  },
  "feel.strike": {
    given: "刀が敵に当たった",
    when: "手応えを決める",
    yields: "中くらいの手応えになる",
  },
  "feel.koban": {
    given: "小判を拾った",
    when: "手応えを決める",
    yields: "軽い手応えになる",
  },
  "feel.none": {
    given: "何も起きていない",
    when: "手応えを決める",
    yields: "手応えはない",
  },
  "input.button": {
    given: "何も押していない",
    when: "画面の跳ぶボタンを押して、離す",
    yields: ["押している間だけ跳ぶが入る"],
  },
  "input.keyboard": {
    given: "何も押していない",
    when: "キーボードの矢印・Z・X・C を押す",
    yields: "右・跳ぶ・斬る・投げるが入る",
  },
  "input.unknown": {
    given: "何も押していない",
    when: "使わないキーを押す",
    yields: "入力は変わらない（同じものを返す）",
  },
});
