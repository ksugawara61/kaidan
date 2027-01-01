import { GEAR_DEFS, GEARS } from "../shared/gear/index.ts";
import {
  formatMaterials,
  MATERIALS,
  type MaterialLine,
  summarizeMaterials,
} from "../shared/material/index.ts";
import type { GearKind, Materials } from "../shared/material/types.ts";
import type { Stash } from "./sub-domains/stash/index.ts";

/** 素材が作るのに足りているか */
const covers = (have: Materials, need: Materials): boolean =>
  MATERIALS.every((k) => (have[k] ?? 0) >= (need[k] ?? 0));

/** 作るのに使った分を引く（0 になった素材は省く） */
const spend = (have: Materials, need: Materials): Materials =>
  Object.fromEntries(
    MATERIALS.flatMap((k) => {
      const n = (have[k] ?? 0) - (need[k] ?? 0);
      return n > 0 ? [[k, n]] : [];
    }),
  );

/** まだ作っておらず、素材が足りている */
export const canCraft = (stash: Stash, kind: GearKind): boolean =>
  !stash.gear.includes(kind) && covers(stash.materials, GEAR_DEFS[kind].recipe);

/** 素材を使って装備を作る。作れなければそのまま。作った装備は、その枠が空なら持ち込みにも入れる */
export const craftGear = (stash: Stash, kind: GearKind): Stash => {
  if (!canCraft(stash, kind)) return stash;
  const { slot, recipe } = GEAR_DEFS[kind];
  return {
    ...stash,
    materials: spend(stash.materials, recipe),
    gear: GEARS.filter((k) => k === kind || stash.gear.includes(k)),
    loadout: stash.loadout[slot]
      ? stash.loadout
      : { ...stash.loadout, [slot]: kind },
  };
};

/** 作った装備を持ち込みにする。持ち込んでいる装備なら外す。作っていなければそのまま */
export const toggleGear = (stash: Stash, kind: GearKind): Stash => {
  if (!stash.gear.includes(kind)) return stash;
  const { slot } = GEAR_DEFS[kind];
  const { [slot]: current, ...others } = stash.loadout;
  return {
    ...stash,
    loadout: current === kind ? others : { ...others, [slot]: kind },
  };
};

/** 工房の画面の 1 行。recipe は「岩角 ×2、獣の骨 ×2」の形 */
export type GearLine = {
  readonly kind: GearKind;
  readonly name: string;
  readonly slot: "weapon" | "shield";
  readonly power: number;
  readonly effect: string;
  readonly recipe: string;
  readonly owned: boolean;
  readonly craftable: boolean;
  readonly chosen: boolean;
};

/** 工房の画面に出すもの。materials は倉庫の素材、gear は作れる装備の並び */
export type WorkshopSummary = {
  readonly materials: readonly MaterialLine[];
  readonly gear: readonly GearLine[];
};

/** 倉庫を工房の画面に出す形にする */
export const summarizeWorkshop = (stash: Stash): WorkshopSummary => ({
  materials: summarizeMaterials(stash.materials),
  gear: GEARS.map((kind) => {
    const { name, slot, power, effect, recipe } = GEAR_DEFS[kind];
    return {
      kind,
      name,
      slot,
      power,
      effect,
      recipe: formatMaterials(recipe),
      owned: stash.gear.includes(kind),
      craftable: canCraft(stash, kind),
      chosen: stash.loadout[slot] === kind,
    };
  }),
});
