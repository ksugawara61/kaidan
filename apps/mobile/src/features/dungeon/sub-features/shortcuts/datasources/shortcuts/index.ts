import type { Job, Shortcut } from "@kaidan/core";
import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "kaidan/shortcuts/v1";

/** 職業ごとのショートカットの枠（左から）。空の枠は undefined */
type ShortcutsData = Partial<Record<Job, (Shortcut | undefined)[]>>;

/** 枠の中身として読めるか（矢の種類・杖の見た目と冒険のシード・技の種類を持っている） */
const isShortcut = (value: unknown): value is Shortcut => {
  if (typeof value !== "object" || value === null) return false;
  const slot = value as Record<string, unknown>;
  if (slot.type === "arrow") return typeof slot.kind === "string";
  if (slot.type === "staff")
    return (
      typeof slot.appearance === "string" &&
      typeof slot.look === "string" &&
      typeof slot.run === "number"
    );
  return slot.type === "skill" && typeof slot.skill === "string";
};

/** 職業ごとの枠を読む。冒険をまたいで残る（杖の枠は、ほかの冒険のものを service が空として扱う）。ないか壊れているときは空。保存で null になった空の枠は undefined に戻す */
export const getShortcutsData = async (): Promise<ShortcutsData> => {
  const json = await AsyncStorage.getItem(KEY);
  if (!json) return {};
  try {
    const parsed: unknown = JSON.parse(json);
    if (typeof parsed !== "object" || parsed === null) return {};
    return Object.fromEntries(
      Object.entries(parsed).map(([job, slots]: [string, unknown]) => [
        job,
        Array.isArray(slots)
          ? slots.map((s: unknown) => (isShortcut(s) ? s : undefined))
          : [],
      ]),
    );
  } catch {
    return {};
  }
};

/** 職業ごとの枠をまとめて保存する */
export const setShortcutsData = async (data: ShortcutsData): Promise<void> => {
  await AsyncStorage.setItem(KEY, JSON.stringify(data));
};
