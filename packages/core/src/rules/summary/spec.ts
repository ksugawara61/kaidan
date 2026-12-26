import { defineSpec } from "spec-contract";

export const spec = defineSpec("summary", {
  armed: {
    given: "剣を装備して階段の上に立っている",
    when: "画面に出す値をまとめる",
    yields: [
      "攻撃力に剣の上乗せが入る",
      "階段の上にいることと、次のレベルに要る経験値が分かる",
      "持ち物は名前と動詞にまとまる",
    ],
  },
});
