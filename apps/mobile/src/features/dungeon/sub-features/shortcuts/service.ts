import type { Action, GameSummary, Job, Shortcut } from "@kaidan/core";
import { type ReactNode, useEffect, useState } from "react";
import { getShortcutsData, setShortcutsData } from "./datasources/shortcuts";
import {
  transformAssign,
  transformLiveSlots,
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
 * ショートカットの 3 枠。枠の中身は職業ごとに端末へ保存し、矢と技は次の冒険でも使う（杖はその冒険の間だけ）。
 * 押すと矢を撃つか技を出し（1 手）、空の枠を押すか長押しで登録の一覧を開く
 */
export const useService = ({ summary, onAction, children }: Params) => {
  const [saved, setSaved] = useState<Saved>({});
  useEffect(() => {
    void getShortcutsData().then(setSaved);
  }, []);
  // 登録の一覧を開いている枠。閉じていれば undefined
  const [editing, setEditing] = useState<number>();
  // ほかの冒険で登録した杖の枠は空として扱う（杖の枠はその冒険の間だけ）
  const slots = transformLiveSlots(saved[summary.job] ?? [], {
    seed: summary.seed,
  });
  const { actions, ...view } = transformShortcuts(summary, slots);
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

  return {
    ...view,
    children,
    // 冒険が終わったら押せなくする
    disabled: summary.status !== "playing",
    summary,
    // 登録の一覧を開いている枠と、その枠に今入っている物。開いていなければ undefined
    picker: editing !== undefined && {
      index: editing,
      current: slots[editing],
    },
    /** 枠を押した。空なら登録の一覧を開き、入っていて使えるなら使う（使えなければ何もしない） */
    handlePress: (i: number) => {
      if (view.empty[i]) return setEditing(i);
      const action = actions[i];
      if (action) onAction(action);
    },
    /** 枠を長押しした。入れ替えるため登録の一覧を開く */
    handleLongPress: (i: number) => setEditing(i),
    /** 一覧で選んだ物を枠に入れる */
    handleChoose: (shortcut: Shortcut) => assign(shortcut),
    handleClear: () => assign(undefined),
    handleClose: () => setEditing(undefined),
  };
};
