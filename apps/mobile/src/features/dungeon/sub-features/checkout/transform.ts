import type { GameSummary } from "@kaidan/core";

/**
 * 店主の確認の窓。message は店主の言葉、payLabel・leaveLabel は「払う」「払わずに出る」のボタンの文字
 * （売るだけなら「売る」「売らずに出る」）、canPay はお金が足りて「払う」を押せる
 */
export type CheckoutView = {
  message: string;
  payLabel: string;
  leaveLabel: string;
  canPay: boolean;
};

/**
 * 店主の確認（summary.checkout）を、窓に出す言葉とボタンの文字にする。確かめていなければ undefined。
 * 払う物がなく売るだけなら「売る」
 */
export const transformCheckout = (
  summary: Pick<GameSummary, "checkout">,
): CheckoutView | undefined => {
  if (!summary.checkout) return undefined;
  const { owed, sales, canPay } = summary.checkout;
  const parts = [
    ...(owed > 0 ? [`お代は ${owed} ゴールド`] : []),
    ...(sales > 0 ? [`お買い取りは ${sales} ゴールド`] : []),
  ];
  return {
    message: `${parts.join("、")}です。${canPay ? "" : "\nお金が足りませんよ。"}`,
    payLabel: owed > 0 ? "払う" : "売る",
    leaveLabel: owed > 0 ? "払わずに出る" : "売らずに出る",
    canPay,
  };
};
