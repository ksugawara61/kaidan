import { parseStash, type Stash } from "@kaidan/core";
import AsyncStorage from "@react-native-async-storage/async-storage";

/** home の datasources/stash と同じ場所（持ち帰った素材・作った装備・持ち込み） */
const KEY = "kaidan/stash/v1";

/** 倉庫を読む。ないか壊れているときは空の倉庫 */
export const getStashData = async (): Promise<Stash> =>
  parseStash(await AsyncStorage.getItem(KEY));

/** 装備を作った・持ち込みを変えたあとの倉庫を保存する */
export const setStashData = async (stash: Stash): Promise<void> => {
  await AsyncStorage.setItem(KEY, JSON.stringify(stash));
};
