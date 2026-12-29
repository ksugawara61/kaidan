import { defineSpec } from "spec-contract";

export const spec = defineSpec("store", {
  dispatch: {
    given: "状態から作った store を購読している",
    when: "行動を dispatch する",
    yields: [
      "状態が step の結果に入れ替わる",
      "最後の 1 手として、その手・1 手前の状態・起きたことを持つ",
      "購読側に新しい値が 1 回届く",
    ],
  },
  unchanged: {
    given: "冒険が終わった状態から作った store を購読している",
    when: "行動を dispatch する",
    yields: "状態は変わらず、購読側にも届かない",
  },
  unsubscribe: {
    given: "購読をやめた",
    when: "行動を dispatch する",
    yields: "購読側に届かない",
  },
});
