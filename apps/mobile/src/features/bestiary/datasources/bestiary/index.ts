import { type Bestiary, loadBestiary } from "@kaidan/core";
import AsyncStorage from "@react-native-async-storage/async-storage";

/** home の sub-features/hunt の datasources/hunt と同じ場所（ボスごとの倒した回数と最大・最小） */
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
 * 討伐図鑑を保存する。記録から作った図鑑も、開いたときに保存しておく
 * （冒険の記録は 50 件で古いものから消えるので、あとで作り直すと回数が減る）
 */
export const setBestiaryData = async (bestiary: Bestiary): Promise<void> => {
  await AsyncStorage.setItem(KEY, JSON.stringify(bestiary));
};
