import type { RunRecord } from "#game/rules/record/index.ts";
import { DUNGEON_DEFS, DUNGEONS } from "#game/shared/dungeon/index.ts";
import {
  type BossKind,
  type BossSize,
  bossSize,
  isBoss,
} from "#game/sub-domains/floor/sub-domains/boss/size.ts";
import { ENEMY_STATS } from "#game/sub-domains/floor/sub-domains/enemy/stats.ts";
import { runKey } from "#workshop/sub-domains/stash/index.ts";
import {
  addTrophy,
  type Bestiary,
  EMPTY_BESTIARY,
  isLarger,
  type Measure,
  parseBestiary,
  type Trophies,
} from "../index.ts";

/** 図鑑に入る冒険の形（記録のうち、倒したボスと大きさを決めるところ） */
type Hunt = Pick<RunRecord, "seed" | "endedAt" | "status" | "dungeon">;

/**
 * その冒険で倒したボスと、その大きさ。ボスを倒していなければ undefined。
 * ダンジョンが入る前（ボスがいなかった頃）の記録は、地下 25 階に着いてもボスを倒していないので数えない
 */
export const huntedBoss = (
  run: Hunt,
): { boss: BossKind; measure: Measure } | undefined => {
  if (run.status !== "cleared" || !run.dungeon) return undefined;
  const boss = DUNGEON_DEFS[run.dungeon].boss;
  const size = bossSize(boss, run.seed);
  if (!isBoss(boss)) return undefined;
  return size && { boss, measure: { ...size, key: runKey(run) } };
};

/** 倒したボスの大きさを図鑑に足す。ボスを倒していないか、同じ冒険をもう数えていれば何もしない */
export const recordHunt = (bestiary: Bestiary, run: Hunt): Bestiary => {
  const hunted = huntedBoss(run);
  return hunted ? addTrophy(bestiary, hunted.boss, hunted.measure) : bestiary;
};

/** 形の合う冒険の記録だけを取り出す（新しい順のまま） */
const toHunts = (json: string | null): Hunt[] => {
  try {
    const value: unknown = json ? JSON.parse(json) : [];
    if (!Array.isArray(value)) return [];
    return value.filter(
      (r): r is Hunt =>
        typeof r === "object" &&
        r !== null &&
        typeof r.seed === "number" &&
        typeof r.endedAt === "number" &&
        (r.dungeon === undefined || r.dungeon in DUNGEON_DEFS),
    );
  } catch {
    return [];
  }
};

/**
 * 保存した図鑑を読む。まだ図鑑を保存したことがなければ（図鑑が入る前から遊んでいれば）、
 * 残っている冒険の記録（新しい順）から古い順に足して作る。どちらの JSON も壊れていれば空の図鑑。
 * pending はこれから足す冒険で、記録にもう入っていても外して作る（足す前の最大をレポートに出すため）
 */
export const loadBestiary = (
  json: string | null,
  recordsJson: string | null,
  pending?: Hunt,
): Bestiary =>
  parseBestiary(json) ??
  toHunts(recordsJson)
    .filter((r) => !pending || runKey(r) !== runKey(pending))
    .reduceRight(recordHunt, EMPTY_BESTIARY);

/**
 * 討伐レポートに出すもの。name はボスの名前、size はこの冒険の大きさ、kills はこの討伐を入れた回数、
 * first は初めての討伐、best は過去の最大を超えた（初めての討伐では false）、
 * previous はこの討伐の前の最大（初めてか、もう数えた冒険なら undefined）
 */
export type HuntReport = {
  readonly boss: BossKind;
  readonly name: string;
  readonly size: BossSize;
  readonly kills: number;
  readonly first: boolean;
  readonly best: boolean;
  readonly previous?: BossSize;
};

/**
 * 過去の最大を超えたか。もう数えた冒険なら、その冒険が最大で、ほかにも倒した回があるとき。
 * 同じシードでもう一度入ると大きさも同じなので、超えない
 */
const isBest = (was: Trophies, measure: Measure, counted: boolean): boolean =>
  counted
    ? was.kills > 1 && was.largest.key === measure.key
    : isLarger(measure, was.largest);

const sizeOf = ({ height, weight }: Measure): BossSize => ({ height, weight });

/**
 * 終わった冒険の討伐レポート。before はこの冒険を足す前の図鑑。ボスを倒していなければ undefined。
 * 同じ冒険をもう数えた図鑑が来たとき（画面を開き直したとき）も、同じ回数・同じ印になる
 */
export const reportHunt = (
  before: Bestiary,
  run: Hunt,
): HuntReport | undefined => {
  const hunted = huntedBoss(run);
  if (!hunted) return undefined;
  const { boss, measure } = hunted;
  const counted = before.counted.includes(measure.key);
  const was = before.bosses[boss];
  const kills = (was?.kills ?? 0) + (counted ? 0 : 1);
  const best = was ? isBest(was, measure, counted) : false;
  return {
    boss,
    name: ENEMY_STATS[boss].name,
    size: sizeOf(measure),
    kills,
    first: kills === 1,
    best,
    ...(was && !counted ? { previous: sizeOf(was.largest) } : {}),
  };
};

/**
 * 図鑑の 1 行（ダンジョンの並びの順のボス）。kills が 0 のボスはまだ倒していない（絵は影だけ）。
 * largest・smallest はいちばん大きい・小さい大きさ
 */
export type BestiaryLine = {
  readonly boss: BossKind;
  readonly name: string;
  readonly dungeon: string;
  readonly kills: number;
  readonly largest?: BossSize;
  readonly smallest?: BossSize;
};

/** 図鑑を画面に出す並びにする */
export const summarizeBestiary = (bestiary: Bestiary): BestiaryLine[] =>
  DUNGEONS.flatMap((d) => {
    const { boss, name: dungeon } = DUNGEON_DEFS[d];
    if (!isBoss(boss)) return [];
    const t = bestiary.bosses[boss];
    const base = { boss, name: ENEMY_STATS[boss].name, dungeon };
    return t
      ? [
          {
            ...base,
            kills: t.kills,
            largest: sizeOf(t.largest),
            smallest: sizeOf(t.smallest),
          },
        ]
      : [{ ...base, kills: 0 }];
  });
