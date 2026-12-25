import { defineSpec } from "spec-contract";

export const spec = defineSpec("save", {
  "round-trip": {
    given: "進行中のゲームの状態がある",
    when: "文字列にして読み戻す",
    yields: "元と同じ状態に戻る",
  },
  "broken-json": {
    when: "壊れた文字列を読む",
    yields: "セーブなしとして扱う",
  },
  "other-version": {
    when: "版の違うセーブを読む",
    yields: "セーブなしとして扱う",
  },
});
