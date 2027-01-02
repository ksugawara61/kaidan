import { ITEM_DEFS } from "#game/shared/item/defs.ts";
import { isUnpaid } from "#game/sub-domains/floor/sub-domains/shop/rules/index.ts";
import { isIdentified } from "#game/sub-domains/knowledge/index.ts";
import type { StaffLook } from "#game/sub-domains/knowledge/types.ts";
import type { GameState, Item, ItemKind, SkillKind } from "#game/types.ts";

/**
 * 攻撃のボタンの上に置くショートカットの中身。矢は 1 本ずつの道具でなく種類で、技は種類で覚える
 * （次の冒険でも同じ枠が使えるように）。杖は種類でなく見た目の名前（StaffSummary の appearance）と、
 * 絵（look）・登録した冒険のシード（run）で覚える。見た目は冒険ごとに入れ替わるので、ほかの冒険の杖の枠は空として扱う。
 * 枠の並びと保存はアプリが持つ
 */
export type Shortcut =
  | { readonly type: "arrow"; readonly kind: ItemKind }
  | { readonly type: "skill"; readonly skill: SkillKind }
  | {
      readonly type: "staff";
      readonly appearance: string;
      readonly look: StaffLook;
      readonly run: number;
    };

/**
 * 矢の種類ごとの残り。持っていなくても種類ごとに 1 行あり（count 0・item なし）、ショートカットに登録できる。
 * item は撃つときに使う持ち物の id、usable は今撃てる（持っていて、払っていない）
 */
export type ArrowSummary = {
  readonly kind: ItemKind;
  readonly name: string;
  readonly count: number;
  readonly item: number | undefined;
  readonly usable: boolean;
};

/** 矢の種類 */
const ARROW_KINDS = (Object.keys(ITEM_DEFS) as ItemKind[]).filter(
  (kind) => ITEM_DEFS[kind].category === "arrow",
);

/** 矢の種類ごとに、持っている束の本数と撃てるかをまとめる（束は種類ごとに 1 つ） */
export const summarizeArrows = (state: GameState): ArrowSummary[] =>
  ARROW_KINDS.map((kind) => {
    const bundle = state.bag.inventory.find((i) => i.kind === kind);
    return {
      kind,
      name: ITEM_DEFS[kind].name,
      count: bundle?.count ?? 0,
      item: bundle?.id,
      usable: bundle !== undefined && !isUnpaid(state, bundle.id),
    };
  });

/**
 * 杖の見た目ごとの 1 行（ショートカットに出す）。同じ種類の杖は見た目も同じなので 1 行にまとめる。
 * appearance は見た目の名前（冒険の間は変わらず、種類が分かっても同じ。枠に覚える鍵）、
 * name は見える名前（分かっていれば種類の名前、分からなければ見た目の名前と付けた名前）。
 * held は持っている本数、charges は残りの回数の合計（分からない杖は undefined）、
 * item は振るときに使う持ち物の id、usable は今振れる（払っていて、回数が残っているか分からない）
 */
export type StaffSummary = {
  readonly appearance: string;
  readonly look: StaffLook;
  readonly name: string;
  readonly known: boolean;
  readonly held: number;
  readonly charges: number | undefined;
  readonly item: number | undefined;
  readonly usable: boolean;
};

/**
 * 振る杖を選ぶ。払った杖を先にし、種類が分かっていれば回数の残っている杖から。
 * 分からない杖は回数で選ばず持ち物の順で選ぶ（選び方から空かどうかが分からないように）
 */
const pickStaff = (
  state: GameState,
  staffs: readonly Item[],
  known: boolean,
): Item | undefined => {
  const paid = staffs.filter((i) => !isUnpaid(state, i.id));
  const pool = paid.length > 0 ? paid : staffs;
  if (!known) return pool[0];
  return pool.find((i) => i.count > 0) ?? pool[0];
};

/** 杖の種類 1 つを、見た目ごとの 1 行にまとめる */
const summarizeStaff = (
  state: GameState,
  kind: ItemKind,
): StaffSummary | undefined => {
  const { knowledge } = state;
  const appearance = knowledge.appearances[kind];
  if (!appearance) return undefined;
  const known = isIdentified(knowledge, kind);
  const note = knowledge.notes[kind];
  const staffs = state.bag.inventory.filter((i) => i.kind === kind);
  const item = pickStaff(state, staffs, known);
  const charges = staffs.reduce((sum, i) => sum + i.count, 0);
  const shown = known ? ITEM_DEFS[kind].name : appearance.name;
  return {
    appearance: appearance.name,
    // 杖の見た目は杖の候補（STAFF_LOOKS）から選ぶので、絵はいつも杖
    look: appearance.look as StaffLook,
    name: note && !known ? `${shown}（${note}）` : shown,
    known,
    held: staffs.length,
    charges: known ? charges : undefined,
    item: item?.id,
    usable:
      item !== undefined &&
      !isUnpaid(state, item.id) &&
      (!known || item.count > 0),
  };
};

/**
 * 持っている杖の、見た目ごとの行。持ち物に出てくる順に並べる
 * （種類の順に並べると、並びから正体が分かるため）
 */
export const summarizeStaffs = (state: GameState): StaffSummary[] => {
  const kinds: ItemKind[] = [];
  for (const { kind } of state.bag.inventory)
    if (ITEM_DEFS[kind].category === "staff" && !kinds.includes(kind))
      kinds.push(kind);
  return kinds
    .map((kind) => summarizeStaff(state, kind))
    .filter((row): row is StaffSummary => row !== undefined);
};
