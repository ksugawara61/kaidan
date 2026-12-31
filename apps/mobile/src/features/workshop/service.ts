import {
  craftGear,
  EMPTY_STASH,
  type Stash,
  summarizeWorkshop,
  toggleGear,
} from "@kaidan/core";
import { useEffect, useState } from "react";
import { getStashData, setStashData } from "./datasources/stash";
import { transformWorkshop } from "./transform";

/** onBack はタイトルに戻る */
export type Params = { onBack: () => void };

/**
 * 工房。倉庫の素材で武器と盾を作り、次の冒険に持ち込む装備を 1 つずつ選ぶ。
 * 作った装備はなくならない（冒険の中で錆びたり盗まれたりしても、倉庫の装備はそのまま）
 */
export const useService = ({ onBack }: Params) => {
  const [stash, setStash] = useState<Stash>();
  useEffect(() => {
    void getStashData().then(setStash);
  }, []);
  const summary = summarizeWorkshop(stash ?? EMPTY_STASH);
  const view = stash && transformWorkshop(summary);
  const update = (change: (s: Stash) => Stash) => {
    if (!stash) return;
    const next = change(stash);
    setStash(next);
    void setStashData(next);
  };
  const kindAt = (i: number) => summary.gear[i]?.kind;

  return {
    // 倉庫を読むまでは一覧の代わりに loading を持つ（読む前に「作る」を押しても何も起きないため）
    ...(view ?? { loading: true as const }),
    /** 並びの i 番目の装備を、持っていなければ作り、持っていれば持ち込む・外す */
    handlePress: (i: number) => {
      const kind = kindAt(i);
      if (!kind) return;
      update((s) =>
        s.gear.includes(kind) ? toggleGear(s, kind) : craftGear(s, kind),
      );
    },
    handleBack: onBack,
  };
};
