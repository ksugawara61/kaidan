import type { Action, GameSummary } from "@kaidan/core";
import { transformInventory } from "./transform";

/** 持ち物の画面のボタン。閉じるのは画面の中だけで、ほかは行動になる（label は名前を付ける） */
type InventoryCommand =
  | "close"
  | "label"
  | "use"
  | "throw"
  | "drop"
  | "swap"
  | "pickup";

/**
 * 持ち物と足元の道具（summary）、選んでいる行の位置（selected）と名前を入力しているところか（labeling）。
 * onSelect は行を選ぶ（labeling なら名前の入力欄を開く）、onClose は画面を閉じる、onAction は行動する
 */
export type Params = {
  summary: GameSummary;
  selected: number | undefined;
  labeling: boolean;
  onSelect: (index: number | undefined, labeling?: boolean) => void;
  onClose: () => void;
  onAction: (action: Action) => void;
};

/** 持ち物を画面に出す形にし、ボタンを行動にする */
export const useService = ({
  summary,
  selected,
  labeling,
  onSelect,
  onClose,
  onAction,
}: Params) => {
  const view = transformInventory(summary, { selected, labeling });

  return {
    ...view,
    handleSelect: (i: number, editing = false) => onSelect(i, editing),
    /** 持ち物を並べ替える（手番を使わない）。並びが変わるので、選んでいた行は外す（別の道具に移らないように） */
    handleSort: () => {
      onSelect(undefined);
      onAction({ type: "sort" });
    },
    /** 使う・投げる・置く・交換・拾うと画面を閉じる。名前を付けた（label）ときは開いたまま */
    handleAction: (type: InventoryCommand, text = "") => {
      const id = view.ids[selected ?? -1];
      if (type === "label") onSelect(selected, false);
      else onClose();
      if (id !== undefined && type !== "close")
        onAction(type === "pickup" ? { type } : { type, item: id, text });
    },
  };
};
