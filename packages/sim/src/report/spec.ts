import { defineSpec } from "spec-contract";

export const spec = defineSpec("report", {
  summary: {
    given: "踏破・倒れた・手詰まりの冒険の結果がある",
    when: "結果をまとめる",
    yields: [
      "終わり方ごとの回数が数えられる",
      "倒れた・手詰まりの階と死因ごとの回数が数えられる",
    ],
  },
  markdown: {
    given: "まとめた結果がある",
    when: "Markdown にする",
    yields:
      "踏破の割合・持ち帰った素材の合計・部位を壊した回数と、終わった階・死因の表が並ぶ",
  },
});
