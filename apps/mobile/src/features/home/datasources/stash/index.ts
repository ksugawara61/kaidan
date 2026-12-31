import { bankRun, parseStash, type RunRecord, type Stash } from "@kaidan/core";
import AsyncStorage from "@react-native-async-storage/async-storage";

/** 冒険をまたいで残る物（持ち帰った素材）。冒険のセーブとは別の場所に置き、倒れても消さない */
const KEY = "kaidan/stash/v1";

/** 倉庫を読む。ないか壊れているときは空の倉庫 */
export const getStashData = async (): Promise<Stash> =>
  parseStash(await AsyncStorage.getItem(KEY));

/**
 * 終わった冒険で持ち帰った素材を倉庫に足して保存する。
 * 同じ冒険は倉庫が覚えていて二重に足さないので、2 回呼ばれても素材は 1 回分
 */
export const setBankedRunData = async (record: RunRecord): Promise<void> => {
  const stash = await getStashData();
  const next = bankRun(stash, record);
  if (next !== stash) await AsyncStorage.setItem(KEY, JSON.stringify(next));
};
