import { ITEM_DEFS, type ItemCategory } from "../item/defs.ts";
import { isGear, itemName } from "../item/items.ts";
import type { Rng } from "../rng/rng.ts";
import type {
  Appearance,
  Equipment,
  Item,
  ItemKind,
  Knowledge,
} from "../state/types.ts";

/** 薬の見た目の候補。冒険ごとに混ぜて種類に割り当てる */
const POTION_LOOKS: readonly Appearance[] = [
  { name: "赤い薬", look: "red-flask" },
  { name: "緑の薬", look: "green-flask" },
  { name: "青い薬", look: "blue-flask" },
  { name: "灰色の薬", look: "gray-flask" },
  { name: "赤い小瓶", look: "red-vial" },
  { name: "緑の小瓶", look: "green-vial" },
  { name: "青い小瓶", look: "blue-vial" },
  { name: "灰色の小瓶", look: "gray-vial" },
];

/** 石板の見た目の候補 */
const TABLET_LOOKS: readonly Appearance[] = [
  { name: "ひびの入った石板", look: "tablet" },
  { name: "苔むした石板", look: "tomb" },
  { name: "黒い石板", look: "tablet" },
  { name: "白い石板", look: "tomb" },
  { name: "古びた石板", look: "tablet" },
  { name: "重い石板", look: "tomb" },
  { name: "欠けた石板", look: "tablet" },
];

/** 杖の見た目の候補 */
const STAFF_LOOKS: readonly Appearance[] = [
  { name: "樫の杖", look: "violet-staff" },
  { name: "桜の杖", look: "crooked-staff" },
  { name: "竹の杖", look: "violet-staff" },
  { name: "骨の杖", look: "crooked-staff" },
  { name: "鉄の杖", look: "violet-staff" },
  { name: "ねじれた杖", look: "crooked-staff" },
];

/** 見た目が冒険ごとに入れ替わる（使うまで本当の名前が分からない）道具か */
export const isUnidentifiedKind = (kind: ItemKind): boolean => {
  const { category } = ITEM_DEFS[kind];
  return category === "potion" || category === "tablet" || category === "staff";
};

/** 候補を混ぜる（Fisher–Yates） */
const shuffle = <T>(rng: Rng, items: readonly T[]): T[] => {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
};

/** 冒険の始めに、薬・石板の種類ごとに見た目を割り当てる */
export const createKnowledge = (rng: Rng): Knowledge => {
  const kinds = (Object.keys(ITEM_DEFS) as ItemKind[]).filter(
    isUnidentifiedKind,
  );
  const pools: Partial<Record<ItemCategory, Appearance[]>> = {
    potion: shuffle(rng, POTION_LOOKS),
    tablet: shuffle(rng, TABLET_LOOKS),
    staff: shuffle(rng, STAFF_LOOKS),
  };
  const appearances: Partial<Record<ItemKind, Appearance>> = {};
  for (const kind of kinds) {
    const look = pools[ITEM_DEFS[kind].category]?.shift();
    if (look) appearances[kind] = look;
  }
  return { appearances, identified: [], notes: {} };
};

/** 種類の本当の名前が分かっているか（薬・石板以外はいつも分かっている） */
export const isIdentified = (knowledge: Knowledge, kind: ItemKind): boolean =>
  !isUnidentifiedKind(kind) || knowledge.identified.includes(kind);

/** 種類を分かったことにする */
export const identify = (knowledge: Knowledge, kind: ItemKind): Knowledge =>
  isIdentified(knowledge, kind)
    ? knowledge
    : { ...knowledge, identified: [...knowledge.identified, kind] };

/** 道具 1 つが分かっていないか（種類か、武器・盾の +値と呪い） */
export const isUnknownItem = (knowledge: Knowledge, item: Item): boolean =>
  !isIdentified(knowledge, item.kind) ||
  (isGear(item.kind) && item.known === false);

/**
 * プレイヤーに見える名前。分からない薬・石板は見た目の名前に、付けた名前を添える。
 * 武器・盾は +値と呪いが分かるまで種類の名前だけ（呪いを見抜ける職業なら呪いだけ添える）
 */
export const displayName = (knowledge: Knowledge, item: Item): string => {
  const note = knowledge.notes[item.kind];
  const noted = (name: string) => (note ? `${name}（${note}）` : name);
  if (!isIdentified(knowledge, item.kind))
    return noted(knowledge.appearances[item.kind]?.name ?? "見知らぬ道具");
  if (isGear(item.kind) && item.known === false) {
    const { name } = ITEM_DEFS[item.kind];
    // 僧侶は +値が分からなくても呪いは見抜ける
    return knowledge.seesCurses && item.cursed ? `${name}（呪）` : name;
  }
  return item.cursed ? `${itemName(item)}（呪）` : itemName(item);
};

const VERBS: Readonly<Record<ItemCategory, string>> = {
  food: "食べる",
  potion: "飲む",
  tablet: "読む",
  staff: "振る",
  arrow: "撃つ",
  weapon: "装備する",
  shield: "装備する",
};

/**
 * 持ち物の画面に出す 1 行。verb は「使う」の代わりに出す動詞。
 * nameable は名前を付けられる（種類がまだ分からない）か、note は付けている名前
 */
export type ItemSummary = {
  readonly id: number;
  readonly name: string;
  readonly verb: string;
  readonly equipped: boolean;
  readonly nameable: boolean;
  readonly note: string;
};

/** 持ち物の 1 つを、見える名前・使うときの動詞・装備しているかにまとめる */
export const summarizeItem = (
  item: Item,
  state: { equipment: Equipment; knowledge: Knowledge },
): ItemSummary => {
  const { equipment, knowledge } = state;
  const equipped = equipment.weapon === item.id || equipment.shield === item.id;
  const verb = equipped ? "外す" : VERBS[ITEM_DEFS[item.kind].category];
  return {
    id: item.id,
    // 店で拾ってまだ払っていない物は値段を添える
    name:
      item.unpaid === undefined
        ? displayName(knowledge, item)
        : `${displayName(knowledge, item)}（未払い ${item.unpaid} G）`,
    verb,
    equipped,
    nameable: !isIdentified(knowledge, item.kind),
    note: knowledge.notes[item.kind] ?? "",
  };
};
