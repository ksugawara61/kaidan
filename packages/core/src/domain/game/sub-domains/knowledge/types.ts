import type { ItemKind } from "#game/shared/item/types.ts";

/** 薬・石板・杖の見た目。look はアプリが絵を選ぶための鍵 */
/** 薬・石板・杖の見た目。look はアプリが絵を選ぶための鍵 */
export type ItemLook =
  | "red-flask"
  | "green-flask"
  | "blue-flask"
  | "gray-flask"
  | "red-vial"
  | "green-vial"
  | "blue-vial"
  | "gray-vial"
  | "tablet"
  | "tomb"
  | StaffLook;

/** 杖の見た目の絵 */
export type StaffLook = "violet-staff" | "crooked-staff";

export type Appearance = { readonly name: string; readonly look: ItemLook };

/** 冒険ごとに決まる、薬・石板の見た目と、分かった種類・付けた名前 */
/** 冒険ごとに決まる、薬・石板の見た目と、分かった種類・付けた名前 */
export type Knowledge = {
  readonly appearances: Readonly<Partial<Record<ItemKind, Appearance>>>;
  /** 使うか鑑定して、本当の名前が分かった種類 */
  /** 使うか鑑定して、本当の名前が分かった種類 */
  readonly identified: readonly ItemKind[];
  /** プレイヤーが付けた名前（「たぶん回復」など） */
  /** プレイヤーが付けた名前（「たぶん回復」など） */
  readonly notes: Readonly<Partial<Record<ItemKind, string>>>;
};
