import { fitLoadout, GEARS } from "../../../shared/gear/index.ts";
import { addMaterials, MATERIALS } from "../../../shared/material/index.ts";
import type {
  GearKind,
  Loadout,
  Materials,
} from "../../../shared/material/types.ts";

/** 覚えておく持ち帰り済みの冒険の数。これより古いものは忘れる */
const BANKED_LIMIT = 50;

/**
 * 冒険をまたいで端末に残る物（倉庫）。materials は持ち帰った素材、gear は工房で作った装備、
 * loadout は次の冒険に持ち込む装備、banked は素材をもう足した冒険（runKey）で、同じ冒険を二重に足さないために覚えておく
 */
export type Stash = {
  readonly version: 1;
  readonly materials: Materials;
  readonly gear: readonly GearKind[];
  readonly loadout: Loadout;
  readonly banked: readonly string[];
};

export const EMPTY_STASH: Stash = {
  version: 1,
  materials: {},
  gear: [],
  loadout: {},
  banked: [],
};

/** 終わった冒険 1 回を見分ける鍵（シードと終わった時刻） */
export const runKey = (run: {
  readonly seed: number;
  readonly endedAt: number;
}): string => `${run.seed}:${run.endedAt}`;

/** 持ち帰った素材を倉庫に足す。同じ冒険をもう足していれば何もしない */
export const bankRun = (
  stash: Stash,
  run: {
    readonly seed: number;
    readonly endedAt: number;
    readonly materials?: Materials;
  },
): Stash => {
  const key = runKey(run);
  if (stash.banked.includes(key)) return stash;
  return {
    ...stash,
    materials: addMaterials(stash.materials, run.materials ?? {}),
    banked: [key, ...stash.banked].slice(0, BANKED_LIMIT),
  };
};

const isCount = (n: unknown): n is number =>
  typeof n === "number" && Number.isInteger(n) && n > 0;

/** 保存した倉庫の JSON を読む。壊れているか形が違えば空の倉庫 */
export const parseStash = (json: string | null): Stash => {
  try {
    const value: unknown = json ? JSON.parse(json) : undefined;
    if (typeof value !== "object" || value === null) return EMPTY_STASH;
    const { materials, banked, gear, loadout } = value as Partial<
      Record<string, unknown>
    >;
    const counts = (materials ?? {}) as Partial<Record<string, unknown>>;
    const owned = GEARS.filter((k) => Array.isArray(gear) && gear.includes(k));
    const chosen = fitLoadout((loadout ?? {}) as Loadout);
    return {
      version: 1,
      materials: Object.fromEntries(
        MATERIALS.flatMap((k) => (isCount(counts[k]) ? [[k, counts[k]]] : [])),
      ),
      gear: owned,
      // 作っていない装備は持ち込めない
      loadout: Object.fromEntries(
        Object.entries(chosen).filter(([, k]) => owned.includes(k)),
      ),
      banked: Array.isArray(banked)
        ? banked.filter((k) => typeof k === "string")
        : [],
    };
  } catch {
    return EMPTY_STASH;
  }
};
