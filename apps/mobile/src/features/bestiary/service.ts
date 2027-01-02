import { type Bestiary, summarizeBestiary } from "@kaidan/core";
import { useEffect, useState } from "react";
import { getBestiaryData, setBestiaryData } from "./datasources/bestiary";
import { transformBestiary } from "./transform";

/** onBack はタイトルに戻る */
export type Params = { onBack: () => void };

/**
 * 討伐図鑑。ボスごとに倒した回数と、いちばん大きい・小さい 1 回の大きさを並べる。
 * 図鑑を初めて開いたときは残っている冒険の記録から作り、そのまま保存する
 */
export const useService = ({ onBack }: Params) => {
  const [bestiary, setBestiary] = useState<Bestiary>();
  useEffect(() => {
    void getBestiaryData().then((b) => {
      setBestiary(b);
      void setBestiaryData(b);
    });
  }, []);

  return {
    // 図鑑を読むまでは一覧の代わりに loading を持つ
    ...(bestiary
      ? transformBestiary(summarizeBestiary(bestiary))
      : { loading: true as const }),
    handleBack: onBack,
  };
};
