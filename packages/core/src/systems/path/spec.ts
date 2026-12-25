import { defineSpec } from "spec-contract";

export const spec = defineSpec("path", {
  "around-wall": {
    given: "目的地との間に壁がある",
    when: "次の 1 歩を探す",
    yields: "壁を回り込む最短経路の 1 歩目を返す",
  },
  "blocked-by-ally": {
    given: "通路をほかの敵がふさいでいる",
    when: "次の 1 歩を探す",
    yields: "ふさがれたマスには進まない",
  },
  unreachable: {
    given: "目的地が壁で閉じられている",
    when: "次の 1 歩を探す",
    yields: "1 歩目を返さない",
  },
});
