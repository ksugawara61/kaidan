import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { spec } from "./spec";
import { type CheckoutView, transformCheckout } from "./transform";

describe("dungeon-checkout", () => {
  specIt(spec, "none", {
    given: {
      desc: "店主が確かめていない",
      run: () => ({ checkout: undefined }),
    },
    when: { desc: "確認の窓の形を決める", run: transformCheckout },
    yields: {
      desc: "窓を出さない",
      run: (view: CheckoutView | undefined) => expect(view).toBeUndefined(),
    },
  });

  specIt(spec, "pay", {
    given: {
      desc: "払っていない物が 50 ゴールドで、お金が足りる",
      run: () => ({ checkout: { owed: 50, sales: 0, canPay: true } }),
    },
    when: { desc: "確認の窓の形を決める", run: transformCheckout },
    yields: {
      desc: "代金を言い、「払う」「払わずに出る」を押せる",
      run: (view: CheckoutView | undefined) =>
        expect(view).toEqual({
          message: "お代は 50 ゴールドです。",
          payLabel: "払う",
          leaveLabel: "払わずに出る",
          canPay: true,
        }),
    },
  });

  specIt(spec, "short", {
    given: {
      desc: "払っていない物が 50 ゴールドで、お金が足りない",
      run: () => ({ checkout: { owed: 50, sales: 0, canPay: false } }),
    },
    when: { desc: "確認の窓の形を決める", run: transformCheckout },
    yields: {
      desc: "足りないと言い、「払う」は押せない",
      run: (view: CheckoutView | undefined) => {
        expect(view?.message).toContain("お金が足りませんよ");
        expect(view?.canPay).toBe(false);
      },
    },
  });

  specIt(spec, "sell", {
    given: {
      desc: "売りに出した物の買い取り値が 25 ゴールドで、払う物はない",
      run: () => ({ checkout: { owed: 0, sales: 25, canPay: true } }),
    },
    when: { desc: "確認の窓の形を決める", run: transformCheckout },
    yields: {
      desc: "買い取り値を言い、ボタンは「売る」「売らずに出る」になる",
      run: (view: CheckoutView | undefined) =>
        expect(view).toEqual({
          message: "お買い取りは 25 ゴールドです。",
          payLabel: "売る",
          leaveLabel: "売らずに出る",
          canPay: true,
        }),
    },
  });
});
