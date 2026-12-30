import type {
  Action,
  GameSummary,
  ItemKind,
  Shortcut,
  SkillKind,
} from "@kaidan/core";

/** 攻撃のボタンの上に並べる枠の数 */
const SLOT_COUNT = 3;

/** 技で払うものの名前 */
const PAYS = { fullness: "満腹度", hp: "体力" } as const;

/**
 * ショートカットの 3 枠（左から）。icon は絵、badge は右下の数字（矢は残りの本数、技は払う量）、pays は数字の色、
 * usable は今使えるか、label は読み上げ。actions は押したときの行動（使えない・空の枠は undefined）
 */
export type ShortcutsView = {
  icons: ("plus" | "shot-arrow" | SkillKind)[];
  badges: string[];
  pays: ("arrow" | "fullness" | "hp" | "none")[];
  usable: boolean[];
  empty: boolean[];
  labels: string[];
  actions: (Action | undefined)[];
};

/** 登録の一覧。矢の種類（持っていなくても出す）と覚えた技の順。shortcuts は行ごとに枠へ入れる中身 */
export type ShortcutChoicesView = {
  shortcuts: Shortcut[];
  icons: ("shot-arrow" | SkillKind)[];
  names: string[];
  notes: string[];
};

/** 1 枠を画面に出す形（ShortcutsView の 1 列） */
export type ShortcutSlotView = {
  icon: ShortcutsView["icons"][number];
  badge: string;
  pays: ShortcutsView["pays"][number];
  usable: boolean;
  label: string;
  action: Action | undefined;
};

/** 空の枠 */
const EMPTY: ShortcutSlotView = {
  icon: "plus",
  badge: "",
  pays: "none",
  usable: true,
  label: "ショートカットを登録する",
  action: undefined,
};

/** 矢の枠。持っていなくても枠は残り、0 本と出して押せなくする */
export const transformArrowSlot = (
  summary: GameSummary,
  kind: ItemKind,
): ShortcutSlotView => {
  const arrow = summary.arrows.find((a) => a.kind === kind);
  if (!arrow)
    return { ...EMPTY, icon: "shot-arrow", usable: false, label: "矢" };
  const { name, count, item } = arrow;
  const usable = arrow.usable && summary.status === "playing";
  return {
    icon: "shot-arrow",
    badge: `${count}`,
    pays: "arrow",
    usable,
    label: `${name}を撃つ（残り ${count} 本）`,
    action: usable && item !== undefined ? { type: "use", item } : undefined,
  };
};

/** 技の枠。まだ覚えていない技（次の冒険で Lv 1 から始めたときなど）は暗く出す */
export const transformSkillSlot = (
  summary: GameSummary,
  skill: SkillKind,
): ShortcutSlotView => {
  const known = summary.skills.find((k) => k.kind === skill);
  if (!known)
    return {
      ...EMPTY,
      icon: skill,
      usable: false,
      label: "まだ覚えていない技",
    };
  const usable = known.usable && summary.status === "playing";
  return {
    icon: skill,
    badge: `${known.cost}`,
    pays: known.pays,
    usable,
    label: `${known.name}（${PAYS[known.pays]} ${known.cost}）`,
    action: usable ? { type: "skill", skill } : undefined,
  };
};

/** 保存した枠の中身を、今の状態（矢の残り・技の払う量）に合わせて 3 枠に並べる */
export const transformShortcuts = (
  summary: GameSummary,
  /** 枠の中身（左から）。空の枠は undefined */
  slots: readonly (Shortcut | undefined)[],
): ShortcutsView => {
  const views = Array.from({ length: SLOT_COUNT }, (_, i): ShortcutSlotView => {
    const slot = slots[i];
    if (!slot) return EMPTY;
    return slot.type === "arrow"
      ? transformArrowSlot(summary, slot.kind)
      : transformSkillSlot(summary, slot.skill);
  });
  return {
    icons: views.map((v) => v.icon),
    badges: views.map((v) => v.badge),
    pays: views.map((v) => v.pays),
    usable: views.map((v) => v.usable),
    empty: views.map((_, i) => !slots[i]),
    labels: views.map((v) => v.label),
    actions: views.map((v) => v.action),
  };
};

/** 登録の一覧に、矢の種類と覚えた技を並べる */
export const transformShortcutChoices = (
  summary: GameSummary,
): ShortcutChoicesView => {
  const arrows = summary.arrows.map((a) => ({
    shortcut: { type: "arrow", kind: a.kind } as const,
    icon: "shot-arrow" as const,
    name: a.name,
    note: `残り ${a.count} 本`,
  }));
  const skills = summary.skills.map((k) => ({
    shortcut: { type: "skill", skill: k.kind } as const,
    icon: k.kind,
    name: k.name,
    note: `${PAYS[k.pays]} ${k.cost}・${k.description}`,
  }));
  const rows = [...arrows, ...skills];
  return {
    shortcuts: rows.map((r) => r.shortcut),
    icons: rows.map((r) => r.icon),
    names: rows.map((r) => r.name),
    notes: rows.map((r) => r.note),
  };
};

/** 枠に入れ替えたあとの並び（空の枠は undefined） */
export type SlotsView = (Shortcut | undefined)[];

/**
 * index 番目の枠に shortcut を入れた（undefined なら空にした）並びを返す。
 * 同じ物がほかの枠にあればそちらは空にし、同じ物が 2 枠に並ばないようにする
 */
export const transformAssign = (
  slots: readonly (Shortcut | undefined)[],
  shortcut: Shortcut | undefined,
  options: { index: number },
): SlotsView => {
  const key = JSON.stringify(shortcut);
  return Array.from({ length: SLOT_COUNT }, (_, i) => {
    if (i === options.index) return shortcut;
    const slot = slots[i];
    return slot && JSON.stringify(slot) === key ? undefined : slot;
  });
};
