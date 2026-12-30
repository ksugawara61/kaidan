import type { Action, GameSummary, Job, Shortcut } from "@kaidan/core";
import { type ReactNode, useEffect, useState } from "react";
import { getShortcutsData, setShortcutsData } from "./datasources/shortcuts";
import {
  transformAssign,
  transformShortcutChoices,
  transformShortcuts,
} from "./transform";

/** 今の状態（summary）。onAction は枠を押したときの行動、children は枠の下に置くボタン（攻撃など） */
export type Params = {
  summary: GameSummary;
  onAction: (action: Action) => void;
  children?: ReactNode;
};

/** 職業ごとの枠（保存する形） */
type Saved = Partial<Record<Job, (Shortcut | undefined)[]>>;

/**
 * ショートカットの 3 枠。枠の中身は職業ごとに端末へ保存し、次の冒険でも使う。
 * 押すと矢を撃つか技を出し（1 手）、空の枠を押すか長押しで登録の一覧を開く
 */
export const useService = ({ summary, onAction, children }: Params) => {
  const [saved, setSaved] = useState<Saved>({});
  useEffect(() => {
    void getShortcutsData().then(setSaved);
  }, []);
  // 登録の一覧を開いている枠。閉じていれば undefined
  const [editing, setEditing] = useState<number>();
  const slots = saved[summary.job] ?? [];
  const { actions, ...view } = transformShortcuts(summary, slots);
  const choices = transformShortcutChoices(summary);
  const assign = (shortcut: Shortcut | undefined) => {
    if (editing === undefined) return;
    const next = {
      ...saved,
      [summary.job]: transformAssign(slots, shortcut, { index: editing }),
    };
    setSaved(next);
    void setShortcutsData(next);
    setEditing(undefined);
  };
  const current = slots[editing ?? -1];

  return {
    ...view,
    children,
    // 冒険が終わったら押せなくする
    disabled: summary.status !== "playing",
    // 登録の一覧。開いていなければ undefined
    picker: editing !== undefined && {
      title: `ショートカット ${editing + 1} に登録する`,
      icons: choices.icons,
      names: choices.names,
      notes: choices.notes,
      current: choices.shortcuts.map(
        (c) => JSON.stringify(c) === JSON.stringify(current),
      ),
      clearable: current !== undefined,
    },
    /** 枠を押した。空なら登録の一覧を開き、入っていて使えるなら使う（使えなければ何もしない） */
    handlePress: (i: number) => {
      if (view.empty[i]) return setEditing(i);
      const action = actions[i];
      if (action) onAction(action);
    },
    /** 枠を長押しした。入れ替えるため登録の一覧を開く */
    handleLongPress: (i: number) => setEditing(i),
    /** 一覧の i 番目を枠に入れる */
    handleChoose: (i: number) => assign(choices.shortcuts[i]),
    handleClear: () => assign(undefined),
    handleClose: () => setEditing(undefined),
  };
};
