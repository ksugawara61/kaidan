import { defineSpec } from "spec-contract";

export const spec = defineSpec("dungeon-skills", {
  "skills.list": {
    given: "満腹度 6 の Lv 3 の魔法使い（火の玉と吹き飛ばしを覚えている）",
    when: "技の画面に出す形にする",
    yields: [
      "見出しに職業と今の満腹度が出る",
      "技の名前と使う満腹度が覚えた順に並ぶ",
      "満腹度の足りない吹き飛ばしは使えない",
    ],
  },
});
