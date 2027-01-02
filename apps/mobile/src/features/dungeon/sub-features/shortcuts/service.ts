import type { Action, GameSummary, Job, Shortcut } from "@kaidan/core";
import { Children, type ReactNode, useEffect, useState } from "react";
import { getShortcutsData, setShortcutsData } from "./datasources/shortcuts";
import {
  transformAssign,
  transformLiveSlots,
  transformShortcuts,
} from "./transform";

/**
 * 今の状態（summary）。onAction は枠を押したときの行動。
 * children は枠の段の下に並べるもので、先頭がパッド（左下に置く）、残りが右下のボタン（持ち物・攻撃など）
 */
export type Params = {
  summary: GameSummary;
  onAction: (action: Action) => void;
  children?: ReactNode;
};

/** 職業ごとの枠（保存する形） */
type Saved = Partial<Record<Job, (Shortcut | undefined)[]>>;

/**
 * ショートカットの 3 枠。枠の中身は職業ごとに端末へ保存し、矢と技は次の冒険でも使う（杖はその冒険の間だけ）。
 * 押すと矢を撃つか技を出し（1 手）、空の枠を押すか長押しで登録の一覧を開く。
 * 長押しの効かない環境（iPhone の web など）でも入れ替え・外すができるように、「編集」を押すと
 * 枠を押しても使わずに一覧を開く編集中になる（手番は使わない）。1 つ変えるか、もう一度「編集」を押すと終わる
 */
export const useService = ({ summary, onAction, children }: Params) => {
  const [saved, setSaved] = useState<Saved>({});
  useEffect(() => {
    void getShortcutsData().then(setSaved);
  }, []);
  // 登録の一覧を開いている枠。閉じていれば undefined
  const [editing, setEditing] = useState<number>();
  // 編集中（枠を押すと使わずに一覧を開く）
  const [editMode, setEditMode] = useState(false);
  // ほかの冒険で登録した杖の枠は空として扱う（杖の枠はその冒険の間だけ）
  const slots = transformLiveSlots(saved[summary.job] ?? [], {
    seed: summary.seed,
  });
  const { actions, opens, ...view } = transformShortcuts(summary, slots, {
    editing: editMode,
  });
  const assign = (shortcut: Shortcut | undefined) => {
    if (editing === undefined) return;
    const next = {
      ...saved,
      [summary.job]: transformAssign(slots, shortcut, { index: editing }),
    };
    setSaved(next);
    void setShortcutsData(next);
    setEditing(undefined);
    setEditMode(false);
  };

  // 先頭（パッド）は左下、残りは右下に並べる
  const [pad, ...buttons] = Children.toArray(children);

  return {
    ...view,
    pad,
    buttons,
    // 冒険が終わったら押せなくする
    disabled: summary.status !== "playing",
    editMode,
    summary,
    // 登録の一覧を開いている枠と、その枠に今入っている物。開いていなければ undefined
    picker: editing !== undefined && {
      index: editing,
      current: slots[editing],
      currentLabel: view.labels[editing] ?? "",
    },
    /** 枠を押した。空の枠か編集中なら登録の一覧を開き、入っていて使えるなら使う（使えなければ何もしない） */
    handlePress: (i: number) => {
      if (opens[i]) return setEditing(i);
      const action = actions[i];
      if (action) onAction(action);
    },
    /** 「編集」を押した。編集中を始めるか終える */
    handleToggleEdit: () => setEditMode(!editMode),
    /** 枠を長押しした。入れ替えるため登録の一覧を開く */
    handleLongPress: (i: number) => setEditing(i),
    /** 一覧で選んだ物を枠に入れる */
    handleChoose: (shortcut: Shortcut) => assign(shortcut),
    handleClear: () => assign(undefined),
    handleClose: () => setEditing(undefined),
  };
};
