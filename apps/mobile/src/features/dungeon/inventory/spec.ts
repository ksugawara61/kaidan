import { defineSpec } from "spec-contract";

export const spec = defineSpec("dungeon-inventory", {
  "inventory.selected": {
    given: "剣を装備し、パンを持っている",
    when: "パンを選んで持ち物の画面に出す形にする",
    yields: [
      "見出しに数と上限が出る",
      "名前と装備中かが並ぶ",
      "選んだパンの動詞が出る",
    ],
  },
  "inventory.label": {
    given: "まだ分からない薬と、パンを持っている",
    when: "名前を入力しているところで、それぞれを選ぶ",
    yields: [
      "薬は名前を付けられ、入力欄に今の名前が出る",
      "パンは名前を付けられず、入力欄も出ない",
    ],
  },
  "inventory.gone": {
    given: "選んでいた持ち物を使い切った",
    when: "持ち物の画面に出す形にする",
    yields: "何も選んでいないことになる",
  },
  "inventory.underfoot": {
    given: "パンを持ち、足元に剣が落ちている",
    when: "足元の剣と、持っているパンをそれぞれ選ぶ",
    yields: [
      "先頭に足元の剣の行が出て、選ぶと拾うボタンになり、装備はできない",
      "パンを選ぶと、置く代わりに交換のボタンになる",
    ],
  },
});
