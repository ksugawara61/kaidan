import type { GameSummary, Shortcut } from "@kaidan/core";
import { transformShortcutChoices } from "./transform";

/**
 * 今の状態（summary）と、登録する枠（index・今入っている current・その読み上げ currentLabel）。
 * onChoose は一覧の物を枠に入れる、onClear は枠を空にする
 */
export type Params = {
  summary: GameSummary;
  index: number;
  current: Shortcut | undefined;
  currentLabel: string;
  onChoose: (shortcut: Shortcut) => void;
  onClear: () => void;
  onClose: () => void;
};

/** ショートカットの登録の一覧。持っている矢・杖と覚えた技を並べ、今の枠に入っている物に印を付ける */
export const useService = ({
  summary,
  index,
  current,
  currentLabel,
  onChoose,
  onClear,
  onClose,
}: Params) => {
  const { shortcuts, ...choices } = transformShortcutChoices(summary);

  return {
    ...choices,
    title: `ショートカット ${index + 1} に登録する`,
    current: shortcuts.map(
      (c) => JSON.stringify(c) === JSON.stringify(current),
    ),
    // 枠に何か入っていれば、一覧の上に「枠から外す」を出す
    clearNote: current === undefined ? undefined : `今：${currentLabel}`,
    tip: "「編集」を押してから枠を押すと、入れ替え・外すができる（長押しでも開く）。",
    /** 一覧の i 番目を枠に入れる */
    handleChoose: (i: number) => {
      const shortcut = shortcuts[i];
      if (shortcut) onChoose(shortcut);
    },
    handleClear: onClear,
    handleClose: onClose,
  };
};
