import type { Action, GameSummary } from "@kaidan/core";
import { transformSkills } from "./transform";

/** 覚えている技と満腹度（summary）。onClose は画面を閉じる、onAction は行動する */
export type Params = {
  summary: GameSummary;
  onClose: () => void;
  onAction: (action: Action) => void;
};

/** 技を画面に出す形にし、押した技を行動にする */
export const useService = ({ summary, onClose, onAction }: Params) => {
  const { kinds, ...view } = transformSkills(summary);

  return {
    ...view,
    handleClose: onClose,
    /** i 番目の技を使い、画面を閉じる */
    handleUse: (i: number) => {
      const skill = kinds[i];
      onClose();
      if (skill) onAction({ type: "skill", skill });
    },
  };
};
