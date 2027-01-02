import {
  type Bestiary,
  type HuntReport,
  loadBestiary,
  type RunRecord,
  recordHunt,
  reportHunt,
} from "@kaidan/core";
import AsyncStorage from "@react-native-async-storage/async-storage";

/** 討伐図鑑（ボスごとの倒した回数と最大・最小）。冒険の記録（50 件まで）とは別に置き、消さない */
const KEY = "kaidan/bestiary/v1";
/** home の datasources/records と同じ場所。図鑑を初めて作るとき、残っている記録から入れる */
const RECORDS_KEY = "kaidan/records/v1";

/** 討伐図鑑を読む。まだ保存したことがなければ、残っている冒険の記録から作る */
export const getBestiaryData = async (): Promise<Bestiary> =>
  loadBestiary(
    await AsyncStorage.getItem(KEY),
    await AsyncStorage.getItem(RECORDS_KEY),
  );

/**
 * 終わった冒険で倒したボスを討伐図鑑に足して保存し、足す前の図鑑で作った討伐レポートを返す
 * （ボスを倒していなければ undefined で、図鑑は変えない）。
 * 同じ冒険は図鑑が覚えていて二重に数えないので、2 回呼ばれても 1 回分。図鑑を初めて作るときは、
 * 記録にもう入っているこの冒険を外して作ってから足すので、レポートに前の最大が出る。
 * 読み書きに失敗したら reject する（保存できなかった記録の更新は見せない）
 */
export const setHuntedRunData = async (
  record: RunRecord,
): Promise<HuntReport | undefined> => {
  const records = await AsyncStorage.getItem(RECORDS_KEY);
  const before = loadBestiary(await AsyncStorage.getItem(KEY), records, record);
  const after = recordHunt(before, record);
  await AsyncStorage.setItem(KEY, JSON.stringify(after));
  return reportHunt(before, record);
};
