import type { Action, GameSummary, ShopAnswer } from "@kaidan/core";
import type { ReactNode } from "react";
import { transformCheckout } from "./transform";

/** 今の状態（summary）。onAction は答えたときの行動、children は確認の窓の下に置く盤面とボタン */
export type Params = {
  summary: GameSummary;
  onAction: (action: Action) => void;
  children?: ReactNode;
};

/** 店主が確かめていれば窓に出す形にし、押したボタンを答えの行動にする */
export const useService = ({ summary, onAction, children }: Params) => ({
  checkout: transformCheckout(summary),
  children,
  /** 払う・戻る・払わずに出る */
  handleAnswer: (choice: ShopAnswer) => onAction({ type: "answer", choice }),
});
