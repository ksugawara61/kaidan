/** 討伐で測った大きさ 1 つ。height は身長（cm）、weight は体重（kg）、key はその冒険（シードと終わった時刻） */
export type Measure = {
  readonly height: number;
  readonly weight: number;
  readonly key: string;
};

/** 1 種類のボスの討伐の記録。kills は倒した回数、largest・smallest はいちばん大きい・小さい 1 回 */
export type Trophies = {
  readonly kills: number;
  readonly largest: Measure;
  readonly smallest: Measure;
};

/**
 * 討伐図鑑。bosses はボスの種類ごとの記録、counted はもう数えた冒険（Measure.key）で、同じ冒険を二重に数えないために覚えておく。
 * 冒険の記録（50 件で古いものから消える）とは別に保存するので、回数と最大・最小は減らない
 */
export type Bestiary = {
  readonly version: 1;
  readonly bosses: Readonly<Record<string, Trophies>>;
  readonly counted: readonly string[];
};

export const EMPTY_BESTIARY: Bestiary = {
  version: 1,
  bosses: {},
  counted: [],
};

/** 覚えておく数えた冒険の数。これより古いものは忘れる（同じ冒険が何度も届くのは、終わった直後だけ） */
const COUNTED_LIMIT = 50;

/** a が b より大きい（身長で比べ、同じなら体重で比べる）。同じ大きさなら false */
export const isLarger = (a: Measure, b: Measure): boolean =>
  a.height !== b.height ? a.height > b.height : a.weight > b.weight;

/** ボス（boss）を 1 回倒した大きさを図鑑に足す。同じ冒険をもう数えていれば何もしない */
export const addTrophy = (
  bestiary: Bestiary,
  boss: string,
  measure: Measure,
): Bestiary => {
  if (bestiary.counted.includes(measure.key)) return bestiary;
  const was = bestiary.bosses[boss];
  const next: Trophies = was
    ? {
        kills: was.kills + 1,
        largest: isLarger(measure, was.largest) ? measure : was.largest,
        smallest: isLarger(was.smallest, measure) ? measure : was.smallest,
      }
    : { kills: 1, largest: measure, smallest: measure };
  return {
    ...bestiary,
    bosses: { ...bestiary.bosses, [boss]: next },
    counted: [measure.key, ...bestiary.counted].slice(0, COUNTED_LIMIT),
  };
};

const isCount = (n: unknown): n is number =>
  typeof n === "number" && Number.isInteger(n) && n > 0;

const toMeasure = (value: unknown): Measure | undefined => {
  if (typeof value !== "object" || value === null) return undefined;
  const { height, weight, key } = value as Partial<Record<string, unknown>>;
  return isCount(height) && isCount(weight) && typeof key === "string"
    ? { height, weight, key }
    : undefined;
};

const toTrophies = (value: unknown): Trophies | undefined => {
  if (typeof value !== "object" || value === null) return undefined;
  const { kills, largest, smallest } = value as Partial<
    Record<string, unknown>
  >;
  const big = toMeasure(largest);
  const small = toMeasure(smallest);
  return isCount(kills) && big && small
    ? { kills, largest: big, smallest: small }
    : undefined;
};

/**
 * 保存した図鑑の JSON を読む。まだ保存したことがないか壊れていれば undefined（冒険の記録から作り直す合図）。
 * 形が違うボスの記録は捨てる
 */
export const parseBestiary = (json: string | null): Bestiary | undefined => {
  if (!json) return undefined;
  try {
    const value: unknown = JSON.parse(json);
    if (typeof value !== "object" || value === null) return undefined;
    const { bosses, counted } = value as Partial<Record<string, unknown>>;
    const entries = Object.entries((bosses ?? {}) as object).flatMap(
      ([boss, t]) => {
        const trophies = toTrophies(t);
        return trophies ? [[boss, trophies] as const] : [];
      },
    );
    return {
      version: 1,
      bosses: Object.fromEntries(entries),
      counted: Array.isArray(counted)
        ? counted.filter((k) => typeof k === "string")
        : [],
    };
  } catch {
    return undefined;
  }
};
