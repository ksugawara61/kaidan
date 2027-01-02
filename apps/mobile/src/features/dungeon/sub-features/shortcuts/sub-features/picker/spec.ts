import { defineSpec } from "spec-contract";

export const spec = defineSpec("dungeon-shortcuts-picker", {
  "picker.choices": {
    given:
      "Lv 3 の魔法使いが、矢を撃ち尽くし、眠りの杖を 2 本と分からない樫の杖を持っている",
    when: "登録の一覧を出す形にする",
    yields: [
      "0 本の矢は並ばず、持っている杖が持ち物の順に、覚えた技が払う量と説明つきで並ぶ",
      "杖はこの冒険のシードと見た目で登録し、分からない杖は回数を出さない",
    ],
  },
  "picker.none": {
    given: "技のない剣士が、矢も杖も持っていない",
    when: "登録の一覧を出す形にする",
    yields: "何も並ばず、矢や杖を見つけると登録できると案内する",
  },
});
