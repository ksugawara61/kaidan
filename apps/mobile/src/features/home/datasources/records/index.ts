import type { RunRecord } from "@kaidan/core";
import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "kaidan/records/v1";

/** 冒険の記録を読む。新しい順。ないか壊れているときは空 */
export const getRecordsData = async (): Promise<RunRecord[]> => {
  const json = await AsyncStorage.getItem(KEY);
  if (!json) return [];
  try {
    const parsed: unknown = JSON.parse(json);
    return Array.isArray(parsed) ? (parsed as RunRecord[]) : [];
  } catch {
    return [];
  }
};

/** 冒険の記録を新しい順のまま保存する */
export const setRecordsData = async (
  records: readonly RunRecord[],
): Promise<void> => {
  await AsyncStorage.setItem(KEY, JSON.stringify(records));
};
