import { defineSpec } from "spec-contract";

export const spec = defineSpec("dungeon-board", {
  "sharpen.progress": {
    given: "5 手のうち 3 手目を研いでいるコマ",
    when: "研いでいる様子の表示を出す",
    yields: "「研いでいる 3 / 5」と出す",
  },
  "sharpen.result": {
    given: "研ぐ手が止まったコマか、研ぎ終えたコマ",
    when: "研いでいる様子の表示を出す",
    yields: "止まったことか、研ぎ終えたことを出す",
  },
  "sharpen.none": {
    given: "研いでいないコマか、まだ 1 手も進めていない",
    when: "研いでいる様子の表示を出す",
    yields: "何も出さない",
  },
});
