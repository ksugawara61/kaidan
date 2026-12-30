import { defineSpec } from "spec-contract";

export const spec = defineSpec("dungeon-shortcuts", {
  "shortcuts.empty": {
    given: "まだ何も登録していない",
    when: "3 枠を画面に出す形にする",
    yields: "3 枠とも空（足すの絵）で、押しても行動しない",
  },
  "shortcuts.filled": {
    given:
      "木の矢 7 本を持つ Lv 3 の魔法使い（満腹度 6）が、矢・火の玉・吹き飛ばしを登録している",
    when: "3 枠を画面に出す形にする",
    yields: [
      "矢は残りの本数、技は払う満腹度が出る",
      "矢は向いている方向へ撃ち、火の玉はその技を使う行動になる",
      "満腹度の足りない吹き飛ばしは暗く、押しても行動しない",
    ],
  },
  "shortcuts.out": {
    given:
      "矢を撃ち尽くした・まだ覚えていない雷を登録している（次の冒険で Lv 1 から）",
    when: "3 枠を画面に出す形にする",
    yields: [
      "矢の枠は残り 0 本で、押しても行動しない",
      "雷の枠は絵だけ暗く残り、押しても行動しない",
    ],
  },
  "shortcuts.over": {
    given: "冒険が終わった",
    when: "3 枠を画面に出す形にする",
    yields: "どの枠も行動しない",
  },
  "shortcuts.choices": {
    given: "Lv 3 の魔法使い（矢を持っていない）",
    when: "登録の一覧を出す形にする",
    yields: "矢の種類（0 本でも）と、覚えた技が払う量と説明つきで並ぶ",
  },
  "shortcuts.assign": {
    given: "1 枠目に矢、2 枠目に火の玉を登録している",
    when: "3 枠目に矢を入れる",
    yields: "矢は 3 枠目に移り、1 枠目は空になる（同じ物は 2 枠に並ばない）",
  },
});
